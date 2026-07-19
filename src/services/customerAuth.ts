import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { CustomerProfile } from '../types';

export const customerAuth = {
  async getUser(): Promise<User | null> {
    const { data } = await supabase.auth.getUser();
    return data.user;
  },

  onAuthChange(cb: (user: User | null) => void) {
    return supabase.auth.onAuthStateChange((_event, session) => cb(session?.user ?? null));
  },

  async signUp(email: string, password: string, fullName: string, phone: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone_number: phone } },
    });
    if (error) return { error: error.message };
    if (data.user) {
      // Upsert customer profile
      await supabase.from('customer_profiles').upsert({
        user_id: data.user.id,
        full_name: fullName,
        phone_number: phone,
        email,
      }, { onConflict: 'user_id' });
    }
    return {};
  },

  async signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  },

  async signOut() {
    await supabase.auth.signOut({ scope: 'local' });
  },

  async getProfile(userId: string): Promise<CustomerProfile | null> {
    const { data } = await supabase
      .from('customer_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    return data;
  },

  async updateProfile(userId: string, updates: Partial<CustomerProfile>) {
    const { error } = await supabase
      .from('customer_profiles')
      .update(updates)
      .eq('user_id', userId);
    if (error) throw error;
  },
};
