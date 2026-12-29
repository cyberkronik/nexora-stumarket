import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, ArrowRight, HelpCircle, Loader2, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import nexoraLogo from '@/assets/nexora-logo.png';
import SEO from '@/components/seo/SEO';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { createTotpChallenge, verifyTotpChallenge } from '@/lib/mfa';
import { requiresSecondFactor } from '@/lib/mfaAssurance';

interface LoginLocationState {
  intent?: string;
  from?: string;
  requireMfa?: boolean;
}

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState<{ factorId: string; challengeId: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaVerifying, setMfaVerifying] = useState(false);
  const [mfaError, setMfaError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const navigateAfterLogin = useCallback(() => {
    const loginState = location.state as LoginLocationState | null;
    const destination = loginState?.from
      ?? (loginState?.intent === 'verify-seller' ? '/verify-seller' : '/marketplace');
    navigate(destination, { replace: true, state: null });
  }, [location.state, navigate]);

  useEffect(() => {
    let active = true;
    const resumeMfa = async () => {
      setLoading(true);
      setMfaError('');
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!session) return;

        const { data: assurance, error: assuranceError } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (assuranceError) throw assuranceError;

        if (!requiresSecondFactor(assurance.currentLevel, assurance.nextLevel)) {
          navigateAfterLogin();
          return;
        }

        const challenge = await createTotpChallenge();
        if (active) setMfaChallenge(challenge);
      } catch (err) {
        console.error('MFA challenge error:', err);
        if (active) setMfaError('Could not start authenticator verification. Please sign in again.');
      } finally {
        if (active) setLoading(false);
      }
    };

    resumeMfa();
    return () => { active = false; };
  }, [location.key, navigateAfterLogin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      const { data: assurance, error: assuranceError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (requiresSecondFactor(assurance.currentLevel, assurance.nextLevel)) {
        setMfaChallenge(await createTotpChallenge());
        setMfaCode('');
        setMfaError('');
        return;
      }

      toast({ title: 'Welcome back!' });
      navigateAfterLogin();
    } catch (err: unknown) {
      console.error('Login error:', err);
      toast({ title: 'Sign in failed', description: 'Invalid email or password. Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallenge) return;
    setMfaVerifying(true);
    setMfaError('');
    try {
      await verifyTotpChallenge(mfaChallenge, mfaCode.trim());
      toast({ title: 'Welcome back!' });
      navigateAfterLogin();
    } catch (err) {
      console.error('MFA verification error:', err);
      setMfaError('That code was not accepted. Check your authenticator and try again.');
    } finally {
      setMfaVerifying(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setForgotSent(true);
    } catch (err: unknown) {
      console.error('Password reset error:', err);
      toast({ title: 'Error', description: 'Something went wrong. Please try again.', variant: 'destructive' });
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <SEO title="Sign In — Nexora Market" description="Sign in to Nexora Market with your @ufs.ac.za email to access verified student listings, escrow-protected orders, and your messages." path="/login" />
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-[45%] relative overflow-hidden">
        <div className="absolute inset-0 gradient-sunset" />
        <div className="absolute inset-0 pattern-dots opacity-20" />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}
          className="absolute -top-32 -left-32 h-96 w-96 rounded-full border border-primary-foreground/10"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
          className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full border border-primary-foreground/5"
        />
        <div className="relative z-10 flex flex-col justify-between p-12">
          <Link to="/" className="flex items-center gap-3">
            <img src={nexoraLogo} alt="Nexora" className="h-10 w-10 rounded-xl" />
            <span className="font-heading text-2xl font-extrabold text-primary-foreground">Nexora</span>
          </Link>
          <div>
            <motion.h2
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="font-heading text-4xl font-extrabold text-primary-foreground leading-tight mb-4"
            >
              Deals at Your<br />Dorm Door 🎓
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-primary-foreground/60 text-lg max-w-xs"
            >
              The marketplace built by students, for students. Safe, verified, and real.
            </motion.p>
          </div>
          <p className="text-primary-foreground/30 text-xs">© 2026 Nexora Market | By FallNex Industries</p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-background relative">
        <div className="absolute inset-0 pattern-grid opacity-30" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative w-full max-w-sm"
        >
          {/* Mobile logo */}
          <Link to="/" className="flex items-center gap-2.5 mb-8 lg:hidden">
            <img src={nexoraLogo} alt="Nexora" className="h-9 w-9 rounded-xl" />
            <span className="font-heading text-xl font-extrabold text-gradient">Nexora</span>
          </Link>

          {mfaChallenge ? (
            <motion.div key="mfa" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}>
              <div className="mb-6 flex items-center justify-center">
                <div className="h-16 w-16 rounded-2xl gradient-primary flex items-center justify-center shadow-glow-primary">
                  <ShieldCheck className="h-8 w-8 text-primary-foreground" />
                </div>
              </div>
              <h1 className="font-heading text-2xl font-extrabold mb-1 text-center">Verify it’s you</h1>
              <p className="text-muted-foreground text-sm mb-6 text-center">
                Enter the 6-digit code from your authenticator app.
              </p>
              <form onSubmit={handleMfaSubmit} className="flex flex-col gap-4">
                <label htmlFor="mfa-code" className="text-sm font-semibold">Authenticator code</label>
                <input
                  id="mfa-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={mfaCode}
                  onChange={e => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full rounded-2xl border border-input bg-card px-4 py-3.5 text-center text-lg tracking-[0.4em] outline-none focus:ring-2 focus:ring-ring"
                  required
                />
                {mfaError && <p role="alert" className="text-sm text-destructive">{mfaError}</p>}
                <button
                  type="submit"
                  disabled={mfaVerifying || mfaCode.length !== 6}
                  className="gradient-primary flex items-center justify-center gap-2 rounded-2xl py-4 font-heading font-bold text-primary-foreground disabled:opacity-50"
                >
                  {mfaVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify and Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => { setMfaChallenge(null); setMfaCode(''); setMfaError(''); }}
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Back to sign in
                </button>
              </form>
            </motion.div>
          ) : (
          <AnimatePresence mode="wait">
            {!showForgot ? (
              <motion.div key="login" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
                <h1 className="font-heading text-3xl font-extrabold mb-1">Welcome back</h1>
                <p className="text-muted-foreground mb-8">Sign in to continue trading</p>

                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                  <div>
                    <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold">Email</label>
                    <div className="relative group">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                      <input
                        id="login-email"
                        type="email"
                        placeholder="you@university.ac.za"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="w-full rounded-2xl border border-input bg-card pl-11 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="login-password" className="text-sm font-semibold">Password</label>
                      <button
                        type="button"
                        onClick={() => { setShowForgot(true); setForgotEmail(email); }}
                        className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                      >
                        <HelpCircle className="h-3 w-3" /> Forgot?
                      </button>
                    </div>
                    <div className="relative group">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                      <input
                        id="login-password"
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full rounded-2xl border border-input bg-card pl-11 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all"
                        required
                      />
                    </div>
                  </div>
                  {mfaError && <p role="alert" className="text-sm text-destructive">{mfaError}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="gradient-primary mt-1 flex items-center justify-center gap-2 rounded-2xl py-4 font-heading font-bold text-primary-foreground shadow-glow-primary transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Sign In <ArrowRight className="h-4 w-4" /></>}
                  </button>
                </form>

                <p className="mt-8 text-center text-sm text-muted-foreground">
                  New to Nexora?{' '}
                  <Link to="/register" className="font-semibold text-primary hover:underline">Create account</Link>
                </p>
              </motion.div>
            ) : (
              <motion.div key="forgot" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                <button onClick={() => { setShowForgot(false); setForgotSent(false); }} className="mb-6 text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
                  ← Back to sign in
                </button>

                {!forgotSent ? (
                  <>
                    <div className="mb-6 flex items-center justify-center">
                      <div className="h-16 w-16 rounded-2xl gradient-primary flex items-center justify-center shadow-glow-primary">
                        <HelpCircle className="h-8 w-8 text-primary-foreground" />
                      </div>
                    </div>
                    <h1 className="font-heading text-2xl font-extrabold mb-1 text-center">Forgot password?</h1>
                    <p className="text-muted-foreground text-sm mb-8 text-center">Enter your email and we'll send a reset link</p>

                    <form onSubmit={handleForgotPassword} className="flex flex-col gap-5">
                      <div>
                        <label htmlFor="forgot-email" className="sr-only">Email address</label>
                        <div className="relative group">
                          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                          <input
                            id="forgot-email"
                            type="email"
                            placeholder="you@university.ac.za"
                            value={forgotEmail}
                            onChange={e => setForgotEmail(e.target.value)}
                            className="w-full rounded-2xl border border-input bg-card pl-11 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all"
                            required
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={forgotLoading}
                        className="gradient-primary flex items-center justify-center gap-2 rounded-2xl py-4 font-heading font-bold text-primary-foreground shadow-glow-primary transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
                      >
                        {forgotLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send Reset Link'}
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="text-center">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 200 }}
                      className="mx-auto mb-6 h-20 w-20 rounded-full bg-success/15 flex items-center justify-center"
                    >
                      <span className="text-4xl">✉️</span>
                    </motion.div>
                    <h2 className="font-heading text-xl font-bold mb-2">Check your inbox</h2>
                    <p className="text-sm text-muted-foreground mb-6">
                      We sent a password reset link to<br />
                      <span className="font-semibold text-foreground">{forgotEmail}</span>
                    </p>
                    <button
                      onClick={() => { setShowForgot(false); setForgotSent(false); }}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      Back to sign in
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
