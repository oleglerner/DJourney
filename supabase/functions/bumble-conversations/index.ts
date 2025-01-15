import { corsHeaders, handleCors } from "../_shared/cors.ts";
import { BumbleAPI } from "../_shared/bumble/api.ts";
import { BumbleAuth } from "../_shared/bumble/types.ts";
import { logger } from "../_shared/logger.ts";
import { getSupabaseClient } from "../_shared/supabaseClient.ts";
import { generateResponse } from "../_shared/openai.ts";

type ApiResponse = {
    success: boolean;
    data?: unknown;
    message?: {
        type: "error" | "success";
        message: string;
    };
};

Deno.serve(async (req) => {
    // Handle CORS
    const corsResponse = handleCors(req);
    if (corsResponse) return corsResponse;

    try {
        // Get the user's JWT
        const authHeader = req.headers.get("Authorization");
        if (!authHeader) {
            throw new Error("No authorization header");
        }

        // Get admin client
        const supabaseClient = getSupabaseClient(authHeader);

        // Get user from JWT
        const { data: { user }, error: authError } = await supabaseClient.auth
            .getUser(authHeader.replace("Bearer ", ""));

        if (authError || !user) {
            throw new Error("Invalid authentication");
        }

        // Fetch credentials
        const { data: credentialsData, error: dbError } = await supabaseClient
            .from("dating_app_credentials")
            .select("credentials, custom_headers")
            .eq("id", user.id)
            .eq("platform", "bumble")
            .single();

        if (dbError || !credentialsData) {
            throw new Error("No Bumble credentials found");
        }

        // Initialize Bumble API and handle request
        const action = await req.json();
        const bumble = new BumbleAPI({
            cookies: credentialsData.custom_headers.cookies,
        } as BumbleAuth);

        const responseData = await handleBumbleAction(
            bumble,
            action.action,
            action,
        );

        return new Response(
            JSON.stringify({
                success: true,
                data: responseData,
                message: {
                    type: "success",
                    message: "Request completed successfully",
                },
            } as ApiResponse),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
    } catch (error) {
        logger.error("Error processing request:", error);
        return new Response(
            JSON.stringify({
                success: false,
                message: {
                    type: "error",
                    message: error.message,
                },
            } as ApiResponse),
            {
                status: 500,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            },
        );
    }
});

async function handleBumbleAction(
    bumble: BumbleAPI,
    action: string,
    body: any,
): Promise<unknown> {
    switch (action) {
        case "get_all_conversations":
            return await bumble.getConversationsAll();

        case "get_conversation": {
            const { conversation_id } = body;
            if (!conversation_id) {
                throw new Error("Missing conversation_id");
            }
            return await bumble.getChatHistory(conversation_id);
        }

        case "get_unread_conversations":
            return await bumble.getConversationsAwaitingReply();

        case "generate_response": {
            const { conversation_id } = body;
            if (!conversation_id) {
                throw new Error("Missing conversation_id");
            }

            // Get chat history
            const chatHistory = await bumble.getChatHistory(conversation_id);

            // Generate response using OpenAI
            const response = await generateResponse(chatHistory);
            const me =
                chatHistory.filter((i) => i.sender_id !== conversation_id)[0]
                    ?.sender_id || undefined;
            return {
                from_person_id: me,
                to_person_id: conversation_id,
                suggested_response: response,
            };
        }

        case "send_message": {
            const { message, conversation_id, from_person_id, to_person_id } =
                body;
            if (
                !message || !from_person_id || !conversation_id || !to_person_id
            ) {
                throw new Error("Missing required message parameters");
            }

            const success = await bumble.sendMessage({
                message,
                conversation_id,
                from_person_id,
                to_person_id,
            });

            return { success };
        }

        default:
            throw new Error("Invalid action");
    }
}
