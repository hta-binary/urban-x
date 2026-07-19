import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { customerAuth } from '../services/customerAuth';
import { CustomerProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: CustomerProfile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (u: User | null, version: number) => {
    if (!u) { setProfile(null); return; }
    try {
      const p = await customerAuth.getProfile(u.id);
      // Ignore stale responses from aborted/older requests
      if (version !== reqVersion) return;
      setProfile(p);
    } catch (e: any) {
      // net::ERR_ABORTED is harmless (caused by React StrictMode double-mount
      // or a signOut that cancelled this request). Swallow it silently.
      if (e?.name !== 'AbortError' && !String(e?.message ?? '').includes('aborted')) {
        console.warn('loadProfile failed:', e);
      }
      if (version === reqVersion) setProfile(null);
    }
  };

  // Monotonic version counter — bumped on every auth state change so any
  // in-flight requests that resolve after a newer state change are ignored.
  let reqVersion = 0;

  useEffect(() => {
    let mounted = true;
    const bump = () => ++reqVersion;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      const v = bump();
      loadProfile(data.session?.user ?? null, v);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      const v = bump();
      loadProfile(session?.user ?? null, v);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut({ scope: 'local' });
    setUser(null);
    setProfile(null);
  };

  const refresh = async () => {
    const v = ++reqVersion;
    return loadProfile(user, v);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
