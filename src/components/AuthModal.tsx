import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mail, Lock, User as UserIcon, Phone, LogIn, UserPlus } from 'lucide-react';
import { customerAuth } from '../services/customerAuth';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const result = mode === 'signin'
      ? await customerAuth.signIn(email, password)
      : await customerAuth.signUp(email, password, fullName, phone);
    setSubmitting(false);
    if (result.error) { setError(result.error); return; }
    onSuccess();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            className="fixed inset-0 bg-black/50"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div>
                <h3 className="text-lg font-black text-zinc-900">
                  {mode === 'signin' ? 'Welcome back' : 'Create your account'}
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {mode === 'signin' ? 'Sign in to track orders and earn points' : 'Optional — shop without an account too'}
                </p>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-zinc-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-3">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Full Name</label>
                    <div className="mt-1 relative">
                      <UserIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                      <input required value={fullName} onChange={e => setFullName(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Phone</label>
                    <div className="mt-1 relative">
                      <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                      <input required type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Email</label>
                <div className="mt-1 relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input required type="email" value={email} onChange={e => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Password</label>
                <div className="mt-1 relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input required type="password" minLength={6} value={password} onChange={e => setPassword(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                </div>
              </div>

              {error && (
                <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>
              )}

              <button type="submit" disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg disabled:opacity-50">
                {submitting ? 'Please wait…' : mode === 'signin' ? (<><LogIn className="w-4 h-4" /> Sign in</>) : (<><UserPlus className="w-4 h-4" /> Create account</>)}
              </button>

              <div className="text-center text-sm pt-2">
                {mode === 'signin' ? (
                  <>No account?{' '}
                    <button type="button" onClick={() => { setMode('signup'); setError(''); }} className="text-amber-600 font-semibold hover:underline">Sign up</button>
                  </>
                ) : (
                  <>Have an account?{' '}
                    <button type="button" onClick={() => { setMode('signin'); setError(''); }} className="text-amber-600 font-semibold hover:underline">Sign in</button>
                  </>
                )}
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
