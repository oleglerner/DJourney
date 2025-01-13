export interface Database {
  public: {
    Tables: {
      dating_app_credentials: {
        Row: {
          id: string;
          platform: string;
          credentials: any;
          custom_headers: {
            headers: Record<string, string>;
            cookies: Record<string, string>;
          } | null;
          is_custom_auth: boolean;
          last_updated: string;
          created_at: string;
        };
        Insert: {
          id: string;
          platform: string;
          credentials: any;
          custom_headers?: {
            headers: Record<string, string>;
            cookies: Record<string, string>;
          } | null;
          is_custom_auth?: boolean;
          last_updated?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          platform?: string;
          credentials?: any;
          custom_headers?: {
            headers: Record<string, string>;
            cookies: Record<string, string>;
          } | null;
          is_custom_auth?: boolean;
          last_updated?: string;
          created_at?: string;
        };
      };
    };
  };
}