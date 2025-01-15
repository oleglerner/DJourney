import { corsHeaders, handleCors } from "../_shared/cors.ts";
import { DatingService } from "../_shared/dating/service.ts";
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

interface DatingCredentials {
    bumble?: {
        cookies: {
            session: string;
            "HDR-X-User-id": string;
        };
    };
    tinder?: {
        token: string;
        userId: string;
    };
}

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

        // Fetch all dating app credentials
        const { data: credentialsData, error: dbError } = await supabaseClient
            .from("dating_app_credentials")
            .select("platform, credentials, custom_headers")
            .eq("id", user.id);

        if (dbError) {
            throw new Error("Error fetching credentials");
        }

        // Organize credentials by platform
        const credentials: DatingCredentials = {};
        credentialsData?.forEach((cred) => {
            if (cred.platform === "bumble") {
                credentials.bumble = {
                    cookies: cred.custom_headers.cookies,
                };
            } else if (cred.platform === "tinder") {
                credentials.tinder = cred.credentials;
            }
        });

        // Initialize dating service
        const datingService = new DatingService(credentials);

        // Parse request body
        const { platform, action, ...params } = await req.json();
        let responseData: unknown;

        // Handle different actions
        switch (action) {
            case "get_all_conversations":
                responseData = await datingService.getAllConversations(
                    platform,
                );
                break;

            case "get_unread_conversations": {
                responseData = await datingService.getUnreadConversations(
                    platform,
                );
                break;
            }

            case "get_chat_history": {
                if (!params.conversation_id) {
                    throw new Error("Missing conversation_id");
                }
                responseData = await datingService.getChatHistory(
                    platform,
                    params.conversation_id,
                    params.user_id,
                );
                break;
            }

            case "generate_response": {
                if (!params.conversation_id) {
                    throw new Error("Missing conversation_id");
                }

                // Get chat history
                const chatHistory = await datingService.getChatHistory(
                    platform,
                    params.conversation_id,
                );

                // Generate response using OpenAI
                const response = await generateResponse(
                    chatHistory,
                    params.language,
                );
                responseData = {
                    platform,
                    conversation_id: params.conversation_id,
                    suggested_response: response,
                };
                break;
            }

            case "send_message": {
                const success = await datingService.sendMessage(
                    platform,
                    params,
                );
                responseData = { success };
                break;
            }

            default:
                throw new Error("Invalid action");
        }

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
