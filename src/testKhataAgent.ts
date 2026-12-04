import { supabase } from "./lib/supabase";

export async function testKhataAgent() {
    const {
        data: { session },
        error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session) {
        throw new Error("Please sign in first.");
    }

    const { data, error } = await supabase.functions.invoke(
        "khata-agent",
        {
            body: {
                action: "prepare",
                userInput: "Show me all my customers",
            },
        },
    );

    if (error) {
        console.error("Edge Function error:", error);

        // Inspect the actual HTTP response
        if (error.context instanceof Response) {
            console.error("HTTP status:", error.context.status);

            const responseBody = await error.context.clone().text();

            console.error("Server response body:", responseBody);
        }

        throw error;
    }

    console.log("Khata Agent response:", data);

    return data;
}
