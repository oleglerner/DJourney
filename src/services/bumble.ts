import { handleSupabaseError, supabase } from "../lib/supabase";

type BumbleAuthProvider = "facebook" | "apple" | "phone";

interface BumbleCustomCredentials {
  type: "custom";
  cookies: {
    session_cookie_name: string;
    _pin_unauth: string;
    last_referred_web_visit_id: string;
    "HDR-X-User-id": string;
    has_secure_session: string;
    session: string;
  };
  pingback: string;
}

interface BumblePhoneCredentials {
  type: "phone";
  phoneNumber: string;
  verificationCode?: string;
}

interface BumbleSSOCredentials {
  type: "facebook" | "apple";
  token: string;
}

type BumbleCredentials =
  | BumblePhoneCredentials
  | BumbleSSOCredentials
  | BumbleCustomCredentials;

interface BumbleAuthResponse {
  access_token: string;
  user_id: string;
}

export class BumbleService {
  private static instance: BumbleService;
  private authToken: string | null = null;
  private userId: string | null = null;
  private customHeaders: Record<string, string> | null = null;
  private cookies: Record<string, string> | null = null;
  private currentCredentials: BumbleCredentials | null = null;

  private async updateConnectionStatus(
    userId: string,
    isConnected: boolean,
  ): Promise<void> {
    try {
      const { error } = await supabase
        .from("dating_app_credentials")
        .update({
          is_connected: isConnected,
          last_connection_check: new Date().toISOString(),
        })
        .match({ id: userId, platform: "bumble" });

      if (error) {
        console.error("Error updating connection status:", error);
      }
    } catch (error) {
      console.error("Failed to update connection status:", error);
    }
  }

  private async validateAndUpdateConnection(userId: string): Promise<boolean> {
    try {
      if (!this.cookies) {
        await this.updateConnectionStatus(userId, false);
        return false;
      }

      const isValid = await this.testAuth(this.cookies);
      await this.updateConnectionStatus(userId, isValid);
      return isValid;
    } catch (error) {
      console.error("Validation error:", error);
      await this.updateConnectionStatus(userId, false);
      return false;
    }
  }

  async testAuth(
    cookies: Record<string, string>,
  ): Promise<boolean> {
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        throw new Error("No valid Supabase session");
      }

      const response = await fetch(
        `${import.meta.env.VITE_FUNCS_SUPABASE_URL}/functions/v1/test-bumble-auth`,
        {
          method: "POST",
          body: JSON.stringify({
            action: "get_conversations",
            auth_data: {
              cookies,
            },
          }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to test authentication");
      }

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.message || "Authentication validation failed");
      }

      return data;
    } catch (error) {
      console.error(
        "Auth test error:",
        error instanceof Error ? error.message : "Unknown error",
      );
      return false;
    }
  }

  private constructor() {}

  static getInstance(): BumbleService {
    if (!BumbleService.instance) {
      BumbleService.instance = new BumbleService();
    }
    return BumbleService.instance;
  }

  async login(credentials: BumbleCredentials): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("Not authenticated with Supabase");
      }

      if (credentials.type === "custom") {
        // Initialize auth token and user ID for custom auth
        this.authToken = "custom_auth";
        this.userId = user.id;

        // Only validate required cookies
        const requiredCookies = [
          "HDR-X-User-id",
          "session",
        ];

        const missingCookies = requiredCookies.filter(
          (cookie) =>
            !credentials.cookies[cookie as keyof typeof credentials.cookies],
        );

        if (missingCookies.length > 0) {
          throw new Error(
            `Missing required cookies: ${missingCookies.join(", ")}`,
          );
        }

        this.cookies = credentials.cookies;

        // Upsert credentials
        const { error: upsertError } = await supabase
          .from("dating_app_credentials")
          .upsert({
            id: user.id,
            platform: "bumble",
            credentials,
            custom_headers: {
              cookies: this.cookies,
            },
            is_custom_auth: true,
            last_updated: new Date().toISOString(),
          }, { onConflict: "id,platform" });

        if (upsertError) {
          console.error("Error saving credentials:", upsertError);
          return false;
        }

        // Validate and update connection status
        return true;
      }

      // For non-custom auth, upsert credentials
      const { error: upsertError } = await supabase
        .from("dating_app_credentials")
        .upsert({
          id: user.id,
          platform: "bumble",
          credentials,
          custom_headers: null,
          is_custom_auth: false,
          last_updated: new Date().toISOString(),
        }, { onConflict: "id,platform" });

      if (upsertError) {
        console.error("Error saving credentials:", upsertError);
        return false;
      }

      // In a real implementation, this would make a request to Bumble's API
      // For demo purposes, we'll simulate a successful auth
      this.authToken = "simulated_auth_token";
      this.userId = "simulated_user_id";
      this.currentCredentials = credentials;

      // Update connection status for simulated auth
      await this.updateConnectionStatus(user.id, true);

      return true;
    } catch (error) {
      console.error("Bumble login error:", error);
      return false;
    }
  }

  async getUnreadMessages(): Promise<any[]> {
    try {
      // Make the request through our Supabase Edge Function
      const response = await fetch(
        `${import.meta.env.VITE_FUNCS_SUPABASE_URL}/functions/v1/bumble-conversations`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${
              (await supabase.auth.getSession()).data.session?.access_token
            }`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "get_all_conversations",
          }),
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch messages");
      }

      const data = await response.json();

      // Transform the response into our message format
      return data.data.section[1].users.map((user: any) => ({
        id: user.user_id,
        platform: "Bumble",
        from: user.name,
        content: user.last_message?.message || "No messages yet",
        timestamp: new Date(user.last_message?.created_date || Date.now())
          .toISOString(),
        profilePic: user.profile_photo,
        unread: !user.last_message?.is_read,
      }));
    } catch (error) {
      console.error("Error fetching messages:", error);
      return [];
    }
  }

  async sendMessage(conversationId: string, message: string): Promise<boolean> {
    if (!this.authToken) {
      throw new Error("Not authenticated");
    }

    // In a real implementation, this would send to Bumble's API
    // For demo, we'll simulate success
    return true;
  }

  async testCurrentAuth(): Promise<boolean> {
    if (!this.cookies) {
      return false;
    }
    return this.testAuth(this.cookies);
  }

  isAuthenticated(): boolean {
    return !!(this.authToken &&
      (this.customHeaders || this.authToken === "simulated_auth_token"));
  }

  async logout(): Promise<void> {
    if (this.currentCredentials?.type === "custom") {
      // Remove custom headers from database
      await supabase
        .from("dating_app_credentials")
        .delete()
        .match({
          id: (await supabase.auth.getUser()).data.user?.id,
          platform: "bumble",
        });
    }

    this.authToken = null;
    this.userId = null;
    this.customHeaders = null;
    this.currentCredentials = null;

    // Update connection status on logout
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await this.updateConnectionStatus(user.id, false);
    }
  }

  getHeaders(): Record<string, string> {
    if (this.customHeaders) {
      const headers = { ...this.customHeaders };
      if (this.cookies) {
        const cookieString = Object.entries(this.cookies)
          .map(([key, value]) => `${key}=${value}`)
          .join("; ");
        headers["Cookie"] = cookieString;
      }
      return headers;
    }
    // Default headers for normal auth flow
    return {
      "Authorization": `Bearer ${this.authToken}`,
      "X-Bumble-Client": "web",
      "Accept": "*/*",
      "Accept-Language": "en-US,en;q=0.9",
      "Connection": "keep-alive",
      "Content-Type": "application/json",
    };
  }

  getCurrentCredentials(): BumbleCredentials | null {
    return this.currentCredentials;
  }

  updateCustomCredentials(credentials: BumbleCustomCredentials): boolean {
    if (credentials.type !== "custom") return false;

    // Validate required cookies
    const requiredCookies = [
      "session_cookie_name",
      "_pin_unauth",
      "last_referred_web_visit_id",
      "HDR-X-User-id",
      "has_secure_session",
      "session",
    ];

    const missingCookies = requiredCookies.filter(
      (cookie) =>
        !credentials.cookies[cookie as keyof typeof credentials.cookies],
    );

    if (missingCookies.length > 0) {
      console.error(`Missing required cookies: ${missingCookies.join(", ")}`);
      return false;
    }

    if (!credentials.pingback) {
      console.error("X-Pingback header is required");
      return false;
    }

    this.customHeaders = {
      "X-User-ID": credentials.userId,
      "X-Session-ID": credentials.sessionId,
      "X-App-Version": credentials.appVersion || "1.0.0",
      "X-Bumble-Client": "web",
      "X-Pingback": credentials.pingback,
      "x-use-session-cookie": "1",
      "Accept": "*/*",
      "Accept-Language": "en-US,en;q=0.9",
      "Connection": "keep-alive",
      "Content-Type": "application/json",
    };

    this.cookies = credentials.cookies;
    this.userId = credentials.userId;
    this.authToken = credentials.sessionId;
    this.currentCredentials = credentials;
    return true;
  }
}
