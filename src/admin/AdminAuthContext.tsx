import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AdminAuthContextValue {
  session: Session | null;
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const checkAdmin = async (userId: string | undefined, version: number) => {
    if (!userId) {
      setIsAdmin(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();
      // Ignore stale responses
      if (version !== reqVersion) return;
      setIsAdmin(!error && !!data);
    } catch (e: any) {
      // Aborted requests (React StrictMode unmount or signOut) are expected.
      if (e?.name !== 'AbortError' && !String(e?.message ?? '').includes('aborted')) {
        console.warn('checkAdmin failed:', e);
      }
      if (version === reqVersion) setIsAdmin(false);
    }
  };

  // Monotonic version counter — bumped on every auth state change so any
  // in-flight requests that resolve after a newer state change are ignored.
  let reqVersion = 0;

  useEffect(() => {
    let mounted = true;
    const bump = () => ++reqVersion;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      const v = bump();
      await checkAdmin(data.session?.user?.id, v);
      if (mounted) setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      const v = bump();
      await checkAdmin(newSession?.user?.id, v);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    await checkAdmin(data.user?.id, ++reqVersion);
    const { data: adminRow } = await supabase
      .from('admin_users')
      .select('id')
      .eq('user_id', data.user?.id ?? '')
      .maybeSingle();
    if (!adminRow) {
      // Use local signOut so we never hit /auth/v1/logout and produce ERR_ABORTED
      await supabase.auth.signOut({ scope: 'local' });
      return { error: 'This account does not have admin access.' };
    }
    return {};
  };

  const signOut = async () => {
    // scope: 'local' skips the network call so we never hit ERR_ABORTED on unmount
    await supabase.auth.signOut({ scope: 'local' });
    setIsAdmin(false);
  };

  return (
    <AdminAuthContext.Provider
      value={{ session, user: session?.user ?? null, isAdmin, loading, signIn, signOut }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside <AdminAuthProvider>');
  return ctx;
}
