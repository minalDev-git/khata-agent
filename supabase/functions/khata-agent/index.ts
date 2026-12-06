import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { corsHeaders } from "../_shared/cors.ts";
import { routeAgentAction, type AgentActionRequest } from "./actionRouter.ts";

const handler = withSupabase(
  { auth: "user" },
  async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405, headers: corsHeaders },
      );
    }

    try {
      const {
        data: { user },
        error: authError,
      } = await ctx.supabase.auth.getUser();

      if (authError || !user) {
        return Response.json(
          { error: "Unauthorized" },
          { status: 401, headers: corsHeaders },
        );
      }

      const body: unknown = await req.json();
      if (
        typeof body !== "object" ||
        body === null ||
        !("action" in body) ||
        typeof body.action !== "string"
      ) {
        return Response.json(
          { error: "A valid action is required." },
          { status: 400, headers: corsHeaders },
        );
      }

      return await routeAgentAction(
        body as AgentActionRequest,
        user.id,
        ctx.supabase,
        ctx.supabaseAdmin,
      );
    } catch (error) {
      console.error("Edge Function Error:", error);
      return Response.json(
        {
          error: error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
        },
        { status: 500, headers: corsHeaders },
      );
    }
  },
);

export default {
  fetch: async (req: Request) => {
    // Handle CORS preflight before withSupabase performs authentication.
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }

    return handler(req);
  },
};
