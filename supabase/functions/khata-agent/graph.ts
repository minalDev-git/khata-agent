import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { z } from "zod";

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

import {
  GeminiLedgerExtractionSchema,
  LedgerExtractionSchema,
  RequestIntentSchema,
} from "./schemas.ts";
import { validateExtraction } from "./nodes/validate.ts";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { MessagesAnnotation } from "@langchain/langgraph";

import { ToolNode, toolsCondition } from "@langchain/langgraph/prebuilt";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createKhataTools } from "./tools.ts";
import {
  AGENT_SYSTEM_PROMPT,
  EXTRACT_LEDGER_ENTRIES_SYSTEM_PROMPT,
  INTENT_CLASSIFICATION_SYSTEM_PROMPT,
} from "./prompts.ts";

// ------------------------------------------
// 1. Define the graph state
// ------------------------------------------

const KhataState = Annotation.Root({
  userInput: Annotation<string>(),

  extraction: Annotation<
    z.infer<typeof LedgerExtractionSchema> | null
  >({
    default: () => null,
    reducer: (_, value) => value,
  }),
  validation: Annotation<ReturnType<typeof validateExtraction> | null>({
    default: () => null,
    reducer: (_, value) => value,
  }),

  error: Annotation<string | null>({
    default: () => null,
    reducer: (_, value) => value,
  }),
});

// ------------------------------------------
// 2. Configure Gemini
// ------------------------------------------

function createGeminiModel() {
  const apiKey = Deno.env.get("GEMINI_API_KEY");

  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured for the Supabase Edge Function.",
    );
  }

  return new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    apiKey,
    temperature: 0,
  });
}

// ------------------------------------------
// 3. Extraction node
// ------------------------------------------

async function extractLedgerEntries(
  state: typeof KhataState.State,
) {
  try {
    const structuredModel = createGeminiModel().withStructuredOutput(
      GeminiLedgerExtractionSchema,
    );

    const result = await structuredModel.invoke([
      {
        role: "system",
        content: EXTRACT_LEDGER_ENTRIES_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: state.userInput,
      },
    ]);

    // Convert Gemini's optional fields into the nullable
    // fields expected by our application.
    const extraction = LedgerExtractionSchema.parse({
      entries: result.entries.map((entry) => ({
        ...entry,
        description:
          !entry.description || entry.description.toLowerCase() === "null"
            ? null
            : entry.description,
        entry_date: !entry.entry_date ||
            entry.entry_date.toLowerCase() === "null" ||
            entry.entry_date.trim() === ""
          ? null
          : entry.entry_date,
      })),
      requires_confirmation: result.requires_confirmation,
      clarification: !result.clarification ||
          result.clarification.toLowerCase() === "null"
        ? null
        : result.clarification,
    });

    return {
      extraction,
      error: null,
    };
  } catch (error) {
    console.error("Extraction error:", error);

    return {
      extraction: null,
      error: "Could not extract ledger entries.",
    };
  }
}

function validateNode(
  state: typeof KhataState.State,
) {
  return {
    validation: validateExtraction(state.extraction),
  };
}

// ------------------------------------------
// Request intent classification
// ------------------------------------------

export async function classifyUserIntent(
  userInput: string,
) {
  // Simple, unambiguous customer-list requests do not need an LLM call.
  // This keeps the basic CRM operation available even if Gemini is temporarily
  // unreachable from the local Edge Runtime.
  const normalizedInput = userInput
    .toLocaleLowerCase()
    .replace(/[?!.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const asksForCustomerList =
    /\b(all|every)\b.*\bcustomers\b(?!['’])/.test(normalizedInput) ||
    /\b(show|list|display|view)\b.*\bcustomers\b(?!['’])/.test(
      normalizedInput,
    ) ||
    /\bcustomer list\b/.test(normalizedInput);

  const asksForOutstanding =
    /\bkin\b/.test(normalizedInput) &&
    /\b(logo|logon|log)\b/.test(normalizedInput) &&
    /\b(udhaar|baqaya|baqi|qarz)\b/.test(normalizedInput);
  const asksForPayments =
    /\bkin\b/.test(normalizedInput) &&
    /\b(logo|logon|log)\b/.test(normalizedInput) &&
    /\b(paise|paisa|adaigi|wapas|wapis|payment)\b/.test(normalizedInput);

  if (asksForCustomerList) {
    return {
      intent: "customer_list" as const,
      customer_name: null,
    };
  }

  if (asksForOutstanding) {
    return { intent: "customer_outstanding" as const, customer_name: null };
  }

  if (asksForPayments) {
    return { intent: "recent_payments" as const, customer_name: null };
  }

  const intentModel = createGeminiModel().withStructuredOutput(
    RequestIntentSchema,
  );

  const result = await intentModel.invoke([
    {
      role: "system",
      content: INTENT_CLASSIFICATION_SYSTEM_PROMPT,
    },
    {
      role: "user",
      content: userInput,
    },
  ]);

  return result;
}

// ------------------------------------------
// 4. Build the LangGraph workflow
// ------------------------------------------

const graph = new StateGraph(KhataState)
  .addNode("extract", extractLedgerEntries)
  .addNode("validate", validateNode)
  .addEdge(START, "extract")
  .addEdge("extract", "validate")
  .addEdge("validate", END)
  .compile();

// ------------------------------------------
// 5. Public function used by index.ts
// ------------------------------------------

export async function runKhataGraph(
  userInput: string,
) {
  return await graph.invoke({
    userInput,
  });
}

// ------------------------------------------
// 6. Conversational agent state
// ------------------------------------------

const AgentState = Annotation.Root({
  messages: MessagesAnnotation.spec.messages,
});

// ------------------------------------------
// 8. Create the conversational agent graph
// ------------------------------------------

function createAgentGraph(
  supabase: SupabaseClient,
  shopId: string,
) {
  // Create tools using the authenticated shop context.
  const allTools = createKhataTools(supabase, shopId);

  // Keep the conversation agent read-only. Ledger proposals are prepared
  // through the dedicated extraction and owner-approval flow.
  const agentTools = allTools.filter((agentTool) => agentTool.name !== "record_entries");

  // Bind tools to Gemini.
  const modelWithTools = createGeminiModel().bindTools(
    agentTools,
  );

  // ToolNode executes the tool calls requested by Gemini.
  const toolNode = new ToolNode(agentTools, {
    handleToolErrors: true,
  });

  // ------------------------------------------
  // Agent node
  // ------------------------------------------

  async function agentNode(
    state: typeof AgentState.State,
  ) {
    const response = await modelWithTools.invoke([
      new SystemMessage(AGENT_SYSTEM_PROMPT),
      ...state.messages,
    ]);

    return {
      messages: [response],
    };
  }

  // ------------------------------------------
  // Build graph
  // ------------------------------------------

  return new StateGraph(AgentState)
    .addNode("agent", agentNode)
    .addNode("tools", toolNode)
    .addEdge(START, "agent")
    .addConditionalEdges("agent", toolsCondition)
    .addEdge("tools", "agent")
    .compile();
}

// ------------------------------------------
// 9. Public conversational agent function
// ------------------------------------------

export async function runKhataAgent(
  userInput: string,
  supabase: SupabaseClient,
  shopId: string,
) {
  try {
    if (!userInput.trim()) {
      throw new Error("User input cannot be empty.");
    }

    if (!shopId) {
      throw new Error("Shop context is required.");
    }

    // Build a graph for this authenticated shop.
    // This ensures tools always use the correct
    // Supabase client and shop context.
    const agentGraph = createAgentGraph(
      supabase,
      shopId,
    );

    const result = await agentGraph.invoke(
      {
        messages: [
          new HumanMessage(userInput),
        ],
      },
      {
        // Limits graph execution and prevents
        // an indefinitely repeating agent/tool loop.
        recursionLimit: 12,
      },
    );

    const finalMessage = result.messages.at(-1);

    if (!finalMessage) {
      throw new Error("Agent did not produce a response.");
    }

    const responseContent = finalMessage.content;

    const response = typeof responseContent === "string"
      ? responseContent
      : Array.isArray(responseContent)
      ? responseContent
        .filter(
          (part) =>
            typeof part === "object" &&
            part !== null &&
            "text" in part,
        )
        .map((part) => String(part.text))
        .join("\n")
      : String(responseContent);

    return {
      success: true,
      response,
    };
  } catch (error) {
    console.error("Khata agent execution error:", error);

    return {
      success: false,
      response: "Maazrat, abhi aapki darkhwast poori nahi ho saki. Meherbani karke dobara koshish karein.",
      error: error instanceof Error
        ? error.message
        : "Unknown agent execution error.",
    };
  }
}
