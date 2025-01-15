import { createClient } from "@supabase/supabase-js";

export const getSupabaseClient = (authHeader: string) =>
    createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_ANON_KEY") ?? "",
        {
            global: {
                headers: { Authorization: authHeader },
            },
            auth: {
                persistSession: false,
                autoRefreshToken: false,
            },
        },
    );
