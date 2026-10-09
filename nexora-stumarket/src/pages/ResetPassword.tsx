import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Loader2, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import nexoraLogo from '@/assets/nexora-logo.png';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [isRecovery, setIsRecovery] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Check for recovery token in URL hash
    const hash = window.location.hash;
    if (hash.includes('type=recovery')) {
      setIsRecovery(true);
    }

    // Listen for PASSWORD_RECOVERY event
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovery(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast({ title: 'Passwords don\'t match', variant: 'destructive' });
      return;
    }
    if (password.length < 6) {
      toast({ title: 'Password too short', description: 'Must be at least 6 characters', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setDone(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err: any) {
      console.error('Password reset error:', err);
      toast({ title: 'Error', description: 'Could not update your password. Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6 relative">
      <div className="absolute inset-0 pattern-grid opacity-30" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-sm"
      >
        <Link to="/" className="flex items-center gap-2.5 mb-10 justify-center">
          <img src={nexoraLogo} alt="Nexora" className="h-9 w-9 rounded-xl" />
          <span className="font-heading text-xl font-extrabold text-gradient">Nexora</span>
        </Link>

        {done ? (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
            <div className="mx-auto mb-6 h-20 w-20 rounded-full bg-success/15 flex items-center justify-center">
              <CheckCircle className="h-10 w-10 text-success" />
            </div>
            <h1 className="font-heading text-2xl font-bold mb-2">Password updated!</h1>
            <p className="text-sm text-muted-foreground mb-4">Redirecting you to sign in…</p>
          </motion.div>
        ) : !isRecovery ? (
          <div className="text-center">
            <h1 className="font-heading text-2xl font-bold mb-2">Invalid link</h1>
            <p className="text-sm text-muted-foreground mb-6">This password reset link is invalid or expired.</p>
            <Link to="/login" className="text-sm font-medium text-primary hover:underline">Back to sign in</Link>
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-center justify-center">
              <div className="h-16 w-16 rounded-2xl gradient-primary flex items-center justify-center shadow-glow-primary">
                <Lock className="h-8 w-8 text-primary-foreground" />
              </div>
            </div>
            <h1 className="font-heading text-2xl font-extrabold mb-1 text-center">New password</h1>
            <p className="text-muted-foreground text-sm mb-8 text-center">Choose a strong password for your account</p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div>
                <label className="mb-1.5 block text-sm font-semibold">New Password</label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full rounded-2xl border border-input bg-card pl-11 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all"
                    required
                    minLength={6}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold">Confirm Password</label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    className="w-full rounded-2xl border border-input bg-card pl-11 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all"
                    required
                    minLength={6}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="gradient-primary flex items-center justify-center gap-2 rounded-2xl py-4 font-heading font-bold text-primary-foreground shadow-glow-primary transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update Password'}
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default ResetPassword;
