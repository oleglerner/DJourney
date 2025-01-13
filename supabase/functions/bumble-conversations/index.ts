import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js";
import { BumbleAPI } from "../test-bumble-auth/bumble_api.ts";
import { BumbleAuth } from "../test-bumble-auth/types.ts";
import { logger } from "../test-bumble-auth/logger.ts";

// Response type definition
type ApiResponse = {
    success: boolean;
    data?: unknown;
    message?: {
        type: "error" | "success";
        message: string;
    };
};

Deno.serve(async (req) => {
    logger.log("Received request to bumble-conversations");
    try {
        // Handle CORS preflight
        if (req.method === "OPTIONS") {
            return new Response(null, {
                status: 204,
                headers: {
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Methods": "POST, OPTIONS",
                    "Access-Control-Allow-Headers":
                        "authorization, x-client-info, apikey, content-type",
                },
            });
        }

        // Get the user's JWT from the request
        const authHeader = req.headers.get("Authorization");
        if (!authHeader) {
            throw new Error("No authorization header");
        }

        // Initialize Supabase client
        const supabaseClient = createClient(
            Deno.env.get("SUPABASE_URL") ?? "",
            Deno.env.get("SUPABASE_ANON_KEY") ?? "",
            {
                global: {
                    headers: {
                        Authorization: req.headers.get("Authorization")!,
                    },
                },
            },
        );

        // Get user from JWT
        const { data: { user }, error: authError } = await supabaseClient.auth
            .getUser(
                authHeader.replace("Bearer ", ""),
            );

        if (authError || !user) {
            throw new Error("Invalid authentication");
        }

        // Fetch user's Bumble credentials from database
        const { data: credentialsData, error: dbError } = await supabaseClient
            .from("dating_app_credentials")
            .select("credentials, custom_headers")
            .eq("id", user.id)
            .eq("platform", "bumble")
            .single();

        if (dbError || !credentialsData) {
            throw new Error("No Bumble credentials found");
        }

        // Parse request body for action
        const { action } = await req.json();

        // Initialize Bumble API with credentials from DB
        const auth_data: BumbleAuth = {
            cookies: credentialsData.custom_headers.cookies,
        };

        const bumble = new BumbleAPI(auth_data);
        let responseData: unknown;

        // Handle different conversation-related actions
        switch (action) {
            case "get_all_conversations":
                responseData = await bumble.getConversations();
                break;

            case "get_conversation": {
                const { conversation_id } = await req.json();
                if (!conversation_id) {
                    return new Response(
                        JSON.stringify({
                            success: false,
                            message: {
                                type: "error",
                                message: "Missing conversation_id",
                            },
                        } as ApiResponse),
                        {
                            status: 400,
                            headers: { "Content-Type": "application/json" },
                        },
                    );
                }
                responseData = await bumble.getChatHistory(conversation_id);
                break;
            }

            case "get_unread_conversations":
                responseData = await bumble.getConversationsAwaitingReply();
                break;

            default:
                return new Response(
                    JSON.stringify({
                        success: false,
                        message: {
                            type: "error",
                            message: "Invalid action",
                        },
                    } as ApiResponse),
                    {
                        status: 400,
                        headers: { "Content-Type": "application/json" },
                    },
                );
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
            {
                headers: {
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Methods": "POST, OPTIONS",
                    "Access-Control-Allow-Headers":
                        "authorization, x-client-info, apikey, content-type",
                },
            },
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
                headers: {
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*",
                },
            },
        );
    }
});
