import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { BumbleAPI } from "../_shared/bumble/api.ts";
import { BumbleAuth } from "./types.ts";
import { logger } from "../_shared/logger.ts";

logger.log("Server starting...");

// Add type for error/message structure
type MessageType = {
  type: "error" | "success";
  message: string;
};

// Update ApiResponse type
type ApiResponse = {
  success: boolean;
  data?: unknown;
  message?: MessageType;
};

Deno.serve(async (req) => {
  logger.log("Received request");
  try {
    logger.log("=== New Request ===");
    logger.log("Method:", req.method);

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

    // Test endpoint
    if (req.method === "GET") {
      logger.log("Test endpoint called");
      logger.debug("This is a debug message");
      logger.error("This is an error message");
      return new Response(
        JSON.stringify({ message: "Logger test successful" }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Parse request for POST
    const { auth_data, action } = await req.json();
    logger.log("Action:", action);

    if (!auth_data?.cookies?.session || !auth_data?.cookies["HDR-X-User-id"]) {
      logger.error("Missing authentication data");
      return new Response(
        JSON.stringify({
          success: false,
          message: {
            type: "error",
            message: "Missing authentication data",
          },
        } as ApiResponse),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    // Initialize Bumble API
    const bumble = new BumbleAPI(auth_data as BumbleAuth);
    let responseData: unknown;

    logger.log("Processing action:", action);
    // Handle different actions
    switch (action) {
      case "get_conversations":
        responseData = await bumble.getConversations();
        break;

      case "get_awaiting_reply":
        responseData = await bumble.getConversationsAwaitingReply();
        break;

      case "get_chat_history": {
        const { chat_id, message_count } = await req.json();
        if (!chat_id) {
          return new Response(
            JSON.stringify({ error: "Missing chat_id" }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }
        responseData = await bumble.getChatHistory(chat_id, message_count);
        break;
      }

      case "get_all_awaiting":
        responseData = await bumble.getAllAwaitingConversationsHistory();
        break;

      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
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
}, {
  port: 54321,
  onListen: ({ port, hostname }) => {
    logger.log(`Server started at: ${hostname}:${port}`);
  },
});
