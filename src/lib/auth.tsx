import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import Login from '../pages/Login';

const UserContext = createContext<User | null>(null);

export function useUser() {
  const user = useContext(UserContext);
  if (!user) throw new Error('useUser must be used inside AuthGate');
  return user;
}

// Renders the app only once Supabase has finished reading the session, including the ?code=
// that Google login returns with. The router mounts after that, so it can't swallow the code.
export function AuthGate({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Keep the same object on token refresh so the app doesn't re-render for nothing
      setUser((prev) => (prev && prev.id === session?.user.id ? prev : (session?.user ?? null)));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (user === undefined) {
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status" aria-label="Loading">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-primary" />
      </div>
    );
  }
  if (!user) return <Login />;
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}
