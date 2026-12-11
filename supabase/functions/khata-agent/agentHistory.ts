import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AIMessage,
  type BaseMessage,
  ToolMessage,
} from "@langchain/core/messages";

export interface AgentToolStep {
  tool_name: string;
  args: Record<string, unknown>;
  result: unknown;
}

/**
 * Create a database record for an independent agent request.
 */
export async function createAgentRun(
  supabase: SupabaseClient,
  shopId: string,
  inputText: string,
): Promise<string> {
  const { data, error } = await supabase
    .from("agent_runs")
    .insert({
      shop_id: shopId,
      input_kind: "text",
      input_text: inputText,
      status: "running",
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("Agent run creation failed:", error?.message);
    throw new Error("Could not create an agent run.");
  }

  return data.id;
}
/**
 * Convert tool output into a JSON-compatible value for JSONB storage.
 */
function toJsonValue(content: unknown): unknown {
  if (typeof content !== "string") {
    return content ?? null;
  }

  try {
    return JSON.parse(content);
  } catch {
    return { content };
  }
}

/**
 * Extract tool calls and matching tool results from LangGraph messages.
 */
export function extractAgentToolSteps(
  messages: BaseMessage[],
): AgentToolStep[] {
  const toolResults = new Map<string, unknown>();

  for (const message of messages) {
    if (message instanceof ToolMessage) {
      toolResults.set(
        message.tool_call_id,
        toJsonValue(message.content),
      );
    }
  }

  const steps: AgentToolStep[] = [];

  for (const message of messages) {
    if (!(message instanceof AIMessage)) {
      continue;
    }

    for (const toolCall of message.tool_calls ?? []) {
      steps.push({
        tool_name: toolCall.name,
        args: toolCall.args as Record<string, unknown>,
        result: toolCall.id ? toolResults.get(toolCall.id) ?? null : null,
      });
    }
  }

  return steps;
}

/**
 * Save the executed tool calls for an agent run.
 */
export async function saveAgentSteps(
  supabase: SupabaseClient,
  runId: string,
  steps: AgentToolStep[],
): Promise<void> {
  if (steps.length === 0) {
    return;
  }

  const rows = steps.map((step, index) => ({
    run_id: runId,
    step_no: index + 1,
    tool_name: step.tool_name,
    args: step.args,
    result: step.result,
  }));

  const { error } = await supabase
    .from("agent_steps")
    .insert(rows);

  if (error) {
    console.error("Agent steps insertion failed:", error.message);
    throw new Error("Could not save agent execution steps.");
  }
}

/**
 * Mark an agent run as successfully completed.
 */
export async function completeAgentRun(
  supabase: SupabaseClient,
  runId: string,
  reply: string,
): Promise<void> {
  const { error } = await supabase
    .from("agent_runs")
    .update({
      reply,
      status: "completed",
      error: null,
    })
    .eq("id", runId);

  if (error) {
    console.error("Agent run completion failed:", error.message);
    throw new Error("Could not complete the agent run.");
  }
}

/**
 * Mark an agent run as failed.
 */
export async function failAgentRun(
  supabase: SupabaseClient,
  runId: string,
  errorMessage: string,
): Promise<void> {
  const { error } = await supabase
    .from("agent_runs")
    .update({
      status: "failed",
      error: errorMessage,
    })
    .eq("id", runId);

  if (error) {
    console.error("Agent run failure update failed:", error.message);
    throw new Error("Could not update the failed agent run.");
  }
}
