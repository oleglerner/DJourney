import { supabase } from "../lib/supabase";
import { CustomHeaders, PlatformAuth } from "../types";

interface Credentials extends PlatformAuth {
  headers: CustomHeaders;
}

export class BumbleService {
  private static instance: BumbleService;
  private credentials: Record<PlatformAuth, Credentials | null> = {
    bumble: null,
    tinder: null,
  };

  private constructor() {}

  static getInstance(): BumbleService {
    if (!BumbleService.instance) {
      BumbleService.instance = new BumbleService();
    }
    return BumbleService.instance;
  }

  private async callEdgeFunction(
    action: string,
    params: Record<string, any> = {},
  ) {
    const session = await supabase.auth.getSession();
    const accessToken = session.data.session?.access_token;

    if (!accessToken) {
      throw new Error("No valid session found");
    }

    const response = await fetch(
      `${import.meta.env.VITE_FUNCS_SUPABASE_URL}/functions/v1/dating-api`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          ...params,
        }),
      },
    );

    if (!response.ok) {
      throw new Error("Failed to fetch data from Dating API");
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message?.message || "Operation failed");
    }

    return data.data;
  }

  async login(credentials: Credentials): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("Not authenticated with Supabase");
      }

      // Upsert credentials
      const { error: upsertError } = await supabase
        .from("dating_app_credentials")
        .upsert({
          id: user.id,
          platform: credentials.platform,
          credentials: credentials,
          custom_headers: credentials.headers,
          is_custom_auth: true,
          last_updated: new Date().toISOString(),
        }, { onConflict: "id,platform" });

      if (upsertError) {
        console.error("Error saving credentials:", upsertError);
        return false;
      }

      this.credentials[credentials.platform] = credentials;
      return true;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  }

  getCurrentCredentials(platform: PlatformAuth): Credentials | null {
    return this.credentials[platform];
  }

  isAuthenticated(platform?: PlatformAuth): boolean {
    if (platform) {
      return this.credentials[platform] !== null;
    }
    return Object.values(this.credentials).some((cred) => cred !== null);
  }

  async getAllConversations(platform: PlatformAuth) {
    try {
      return await this.callEdgeFunction("get_all_conversations", { platform });
    } catch (error) {
      console.error("Error fetching all conversations:", error);
      throw error;
    }
  }

  async getUnreadConversations(platform?: PlatformAuth) {
    try {
      return await this.callEdgeFunction("get_unread_conversations", {
        platform,
      });
    } catch (error) {
      console.error("Error fetching unread conversations:", error);
      throw error;
    }
  }

  async getChatHistory(
    platform: PlatformAuth,
    conversationId: string,
    userId: string,
  ) {
    try {
      return await this.callEdgeFunction("get_chat_history", {
        platform,
        conversation_id: conversationId,
        user_id: userId,
      });
    } catch (error) {
      console.error("Error fetching chat history:", error);
      throw error;
    }
  }

  async generateResponse(
    platform: PlatformAuth,
    conversationId: string,
    language: string = "en",
  ) {
    try {
      return await this.callEdgeFunction("generate_response", {
        platform,
        conversation_id: conversationId,
        language: language,
      });
    } catch (error) {
      console.error("Error generating response:", error);
      throw error;
    }
  }

  async sendMessage(platform: PlatformAuth, params: any) {
    try {
      return await this.callEdgeFunction("send_message", {
        platform,
        ...params,
      });
    } catch (error) {
      console.error("Error sending message:", error);
      throw error;
    }
  }
}
