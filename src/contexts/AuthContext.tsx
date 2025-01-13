import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthSession, getCurrentSession, signIn, signOut, signUp, subscribeToAuthChanges } from '../lib/auth';

interface AuthContextType {
  session: AuthSession;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession>({
    user: null,
    error: null,
    loading: true
  });

  useEffect(() => {
    // Get initial session
    getCurrentSession().then(({ session: initialSession, error }) => {
      setSession({
        user: initialSession?.user ? {
          id: initialSession.user.id,
          email: initialSession.user.email!
        } : null,
        error,
        loading: false
      });
    });

    // Subscribe to auth changes
    const { data: { subscription } } = subscribeToAuthChanges(setSession);

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleSignIn = async (email: string, password: string) => {
    setSession(prev => ({ ...prev, loading: true }));
    const { data, error } = await signIn(email, password);
    
    if (error) {
      setSession(prev => ({ ...prev, error, loading: false }));
      return { error };
    }

    setSession({
      user: data?.user ? {
        id: data.user.id,
        email: data.user.email!
      } : null,
      error: null,
      loading: false
    });

    return { error: null };
  };

  const handleSignUp = async (email: string, password: string) => {
    setSession(prev => ({ ...prev, loading: true }));
    const { data, error } = await signUp(email, password);
    
    if (error) {
      setSession(prev => ({ ...prev, error, loading: false }));
      return { error };
    }

    setSession({
      user: data?.user ? {
        id: data.user.id,
        email: data.user.email!
      } : null,
      error: null,
      loading: false
    });

    return { error: null };
  };

  const handleSignOut = async () => {
    setSession(prev => ({ ...prev, loading: true }));
    const { error } = await signOut();
    
    if (error) {
      setSession(prev => ({ ...prev, error, loading: false }));
      return { error };
    }

    setSession({
      user: null,
      error: null,
      loading: false
    });

    return { error: null };
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        signIn: handleSignIn,
        signUp: handleSignUp,
        signOut: handleSignOut
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}