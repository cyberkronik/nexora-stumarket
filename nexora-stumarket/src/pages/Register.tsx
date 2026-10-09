import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, GraduationCap, Upload, ArrowRight, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import nexoraLogo from '@/assets/nexora-logo.png';
import SEO from '@/components/seo/SEO';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const Register = () => {
  const [role, setRole] = useState<'buyer' | 'seller'>('buyer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [university, setUniversity] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const ALLOWED_DOMAINS = ['ufs.ac.za', 'ufs4life.ac.za'];

  const trimmedEmail = email.trim().toLowerCase();
  const emailDomain = trimmedEmail.includes('@') ? trimmedEmail.split('@')[1] : '';
  const emailValid = ALLOWED_DOMAINS.includes(emailDomain);
  const showEmailFeedback = trimmedEmail.includes('@') && emailDomain.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const domain = email.trim().toLowerCase().split('@')[1] || '';
    if (!ALLOWED_DOMAINS.includes(domain)) {
      toast({
        title: 'UFS email required',
        description: 'Please sign up with your UFS student email (e.g. you@ufs.ac.za).',
        variant: 'destructive',
      });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name, university },
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) throw error;
      toast({
        title: 'Account created!',
        description: role === 'seller'
          ? 'Verify your email, then sign in to upload your student card.'
          : 'Please check your email to verify your account before signing in.',
      });
      navigate('/login', { state: { intent: role === 'seller' ? 'verify-seller' : undefined } });
    } catch (err: any) {
      console.error('Registration error:', err);
      const msg = err?.code === '23505' ? 'An account with this email already exists.' : 'Registration failed. Please try again.';
      toast({ title: 'Registration failed', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <SEO title="Create your Nexora Market account" description="Join Nexora Market with your @ufs.ac.za email to buy and sell on campus with verified UFS student sellers and escrow-protected payments." path="/register" />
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
              Start Selling<br />in Minutes 🚀
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-primary-foreground/60 text-lg max-w-xs"
            >
              Join verified campus sellers. List your items. Get paid securely.
            </motion.p>
          </div>
          <p className="text-primary-foreground/30 text-xs">© 2026 Nexora Market</p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-background relative overflow-y-auto">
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

          <h1 className="font-heading text-3xl font-extrabold mb-1">Join Nexora</h1>
          <p className="text-muted-foreground mb-8">Create your campus marketplace account</p>

          {/* Role toggle */}
          <div className="mb-6 flex rounded-2xl border border-border p-1 bg-card">
            {(['buyer', 'seller'] as const).map(r => (
              <button
                key={r}
                onClick={() => setRole(r)}
                className={`flex-1 rounded-xl py-3 text-sm font-semibold capitalize transition-all ${
                  role === r ? 'gradient-primary text-primary-foreground shadow-glow-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {r === 'buyer' ? '🛍️ Buyer' : '🏪 Seller'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <label htmlFor="register-name" className="mb-1.5 block text-sm font-semibold">Full Name</label>
              <div className="relative group">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                <input id="register-name" type="text" placeholder="Your full name" value={name} onChange={e => setName(e.target.value)}
                  className="w-full rounded-2xl border border-input bg-card pl-11 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all" required />
              </div>
            </div>
            <div>
              <label htmlFor="register-email" className="mb-1.5 block text-sm font-semibold">University Email</label>
              <div className="relative group">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                <input id="register-email" type="email" placeholder="you@ufs.ac.za" value={email} onChange={e => setEmail(e.target.value)}
                  aria-invalid={showEmailFeedback && !emailValid}
                  aria-describedby="register-email-feedback"
                  className={`w-full rounded-2xl border bg-card pl-11 pr-11 py-3.5 text-sm outline-none focus:ring-2 transition-all ${
                    showEmailFeedback
                      ? emailValid
                        ? 'border-success focus:ring-success/40 focus:border-success'
                        : 'border-destructive focus:ring-destructive/40 focus:border-destructive'
                      : 'border-input focus:ring-ring focus:border-primary'
                  }`} required />
                {showEmailFeedback && (
                  emailValid
                    ? <CheckCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-success" />
                    : <XCircle className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-destructive" />
                )}
              </div>
              {showEmailFeedback && !emailValid && (
                <p id="register-email-feedback" className="mt-1.5 text-xs font-medium text-destructive">
                  Only UFS student emails can register — use your @ufs.ac.za or @ufs4life.ac.za address.
                </p>
              )}
              {showEmailFeedback && emailValid && (
                <p id="register-email-feedback" className="mt-1.5 text-xs font-medium text-success">
                  Great — that's a valid UFS email.
                </p>
              )}
            </div>
            <div>
              <label htmlFor="register-university" className="mb-1.5 block text-sm font-semibold">University</label>
              <div className="relative group">
                <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                <input id="register-university" type="text" placeholder="e.g. Wits University" value={university} onChange={e => setUniversity(e.target.value)}
                  className="w-full rounded-2xl border border-input bg-card pl-11 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all" required />
              </div>
            </div>
            <div>
              <label htmlFor="register-password" className="mb-1.5 block text-sm font-semibold">Password</label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                <input id="register-password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)}
                  className="w-full rounded-2xl border border-input bg-card pl-11 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all" required />
              </div>
            </div>

            {role === 'seller' && (
              <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
                <div className="flex items-start gap-3">
                  <Upload className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold">Student ID required</p>
                    <p className="text-xs text-muted-foreground mt-0.5">After signup, you'll upload your UFS student card for admin review. Selling unlocks once approved.</p>
                  </div>
                </div>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="gradient-primary mt-1 flex items-center justify-center gap-2 rounded-2xl py-4 font-heading font-bold text-primary-foreground shadow-glow-primary transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Create Account <ArrowRight className="h-4 w-4" /></>}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            Already on Nexora?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Register;
