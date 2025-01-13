import { supabase } from './supabase';

export type AuthSession = {
  user: {
    id: string;
    email: string;
  } | null;
  error: Error | null;
  loading: boolean;
};

export async function signIn(email: string, password: string) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    return { data: null, error: error as Error };
  }
}

export async function signUp(email: string, password: string) {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    return { data: null, error: error as Error };
  }
}

export async function signOut() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { error: null };
  } catch (error) {
    return { error: error as Error };
  }
}

export async function getCurrentSession() {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return { session, error: null };
  } catch (error) {
    return { session: null, error: error as Error };
  }
}

export function subscribeToAuthChanges(callback: (session: AuthSession) => void) {
  return supabase.auth.onAuthStateChange((event, session) => {
    callback({
      user: session?.user ? {
        id: session.user.id,
        email: session.user.email!
      } : null,
      error: null,
      loading: false
    });
  });
}