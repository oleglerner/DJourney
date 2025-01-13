import { createClient } from "@supabase/supabase-js";
import { Database } from "./database.types";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables");
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  global: {
    headers: {
      "X-Client-Info": "dating-assistant@1.0.0",
    },
  },
});

// Auth state change listener
supabase.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT" || event === "USER_DELETED") {
    // Clear any cached data
    localStorage.removeItem("dating_app_credentials");
  }
});

// Error handling wrapper
export async function handleSupabaseError<T>(
  promise: Promise<{ data: T | null; error: any }>,
): Promise<T> {
  const { data, error } = await promise;

  if (error) {
    console.error("Supabase error:", error);

    if (error.code === "PGRST301") {
      throw new Error("Database row level security policy violation");
    }

    if (error.code === "42P01") {
      throw new Error("Database table not found");
    }

    if (error.code === "23505") {
      throw new Error("Unique constraint violation");
    }

    throw new Error(error.message || "An unexpected error occurred");
  }

  if (!data) {
    throw new Error("No data returned from Supabase");
  }

  return data;
}
