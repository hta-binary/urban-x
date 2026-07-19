import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, LogOut, Package, Heart, Award, ChevronDown } from 'lucide-react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { CustomerProfile } from '../types';
import { customerAuth } from '../services/customerAuth';
import { loyaltyService } from '../services/loyaltyService';

interface AccountMenuProps {
  user: SupabaseUser | null;
  profile: CustomerProfile | null;
  onSignOut: () => void;
  onSignInClick: () => void;
  onOpenAccount: (tab: 'orders' | 'wishlist' | 'loyalty' | 'addresses') => void;
}

export default function AccountMenu({ user, profile, onSignOut, onSignInClick, onOpenAccount }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const [points, setPoints] = useState<number>(profile?.loyalty_points ?? 0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    loyaltyService.getBalance(user.id).then(setPoints);
  }, [user]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  if (!user) {
    return (
      <button
        onClick={onSignInClick}
        className="hidden sm:inline-flex items-center gap-1.5 px-3 h-11 rounded-xl bg-zinc-50 border border-zinc-200 hover:border-zinc-300 text-zinc-700 hover:text-zinc-950 text-xs font-semibold transition"
      >
        <User className="w-4 h-4" />
        Sign in
      </button>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-2 px-3 h-11 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 transition"
      >
        <div className="w-6 h-6 rounded-full bg-amber-500 text-zinc-900 flex items-center justify-center font-black text-xs">
          {profile?.full_name?.[0]?.toUpperCase() ?? user.email?.[0]?.toUpperCase() ?? 'U'}
        </div>
        <span className="hidden md:inline max-w-[100px] truncate">{profile?.full_name?.split(' ')[0] ?? 'Account'}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute right-0 top-full mt-2 w-72 bg-white border border-zinc-200 rounded-2xl shadow-xl overflow-hidden z-40"
          >
            <div className="p-4 bg-gradient-to-br from-amber-50 to-amber-100/50 border-b border-amber-200/50">
              <div className="text-xs text-amber-700 uppercase font-semibold tracking-wider">Loyalty Points</div>
              <div className="text-3xl font-black text-amber-900 mt-0.5">{points}</div>
              <div className="text-[11px] text-amber-700">= ৳{points} off your next order</div>
            </div>
            <div className="py-1">
              <MenuItem icon={Package} label="My Orders" onClick={() => { onOpenAccount('orders'); setOpen(false); }} />
              <MenuItem icon={Heart}   label="Wishlist"  onClick={() => { onOpenAccount('wishlist'); setOpen(false); }} />
              <MenuItem icon={Award}   label="Loyalty History" onClick={() => { onOpenAccount('loyalty'); setOpen(false); }} />
              <MenuItem icon={User}    label="Saved Addresses" onClick={() => { onOpenAccount('addresses'); setOpen(false); }} />
            </div>
            <div className="border-t border-zinc-100 p-1">
              <button onClick={() => { onSignOut(); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg">
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MenuItem({ icon: Icon, label, onClick }: any) {
  return (
    <button onClick={onClick}
      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50">
      <Icon className="w-4 h-4 text-zinc-400" />
      {label}
    </button>
  );
}
