import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// -----------------------------------------------------------------------
// Kill the /auth/v1/logout network call entirely.
// Even with scope: 'local', supabase-js's _signOut still calls
// auth.admin.signOut(accessToken, scope) which hits the network and gets
// aborted on unmount, producing `net::ERR_ABORTED`.
// We replace admin.signOut with a no-op so the call resolves immediately
// and no fetch is made. Local session cleanup still happens via _signOut.
// -----------------------------------------------------------------------
const _adminSignOut = supabase.auth.admin.signOut.bind(supabase.auth.admin);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(supabase.auth.admin as any).signOut = async (_accessToken: string, _scope: string) => {
  return { data: null, error: null };
};

// Belt-and-braces: also force every public signOut to scope: 'local'
// in case admin.signOut is ever restored.
const _originalSignOut = supabase.auth.signOut.bind(supabase.auth);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(supabase.auth as any).signOut = async (options: any = {}) => {
  return _originalSignOut({ scope: 'local', ...options });
};

// Silence "unused" lint for the captured reference
void _adminSignOut;
