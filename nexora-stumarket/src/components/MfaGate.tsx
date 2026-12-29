import { ReactNode, useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { requiresSecondFactor } from '@/lib/mfaAssurance';

const MfaGate = ({ children }: { children: ReactNode }) => {
  const { user, session, loading } = useAuth();
  const location = useLocation();
  const userId = user?.id;
  const accessToken = session?.access_token;
  const isLoginPage = location.pathname === '/login';
  const [status, setStatus] = useState<'checking' | 'ok' | 'required' | 'error'>('checking');

  useEffect(() => {
    if (!userId || !accessToken || isLoginPage) {
      setStatus('ok');
      return;
    }

    let active = true;
    setStatus('checking');

    const checkAssurance = async () => {
      try {
        const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (error) throw error;
        if (active) {
          setStatus(requiresSecondFactor(data.currentLevel, data.nextLevel) ? 'required' : 'ok');
        }
      } catch (error) {
        console.error('Could not check MFA assurance level:', error);
        if (active) setStatus('error');
      }
    };

    checkAssurance();
    return () => { active = false; };
  }, [userId, accessToken, isLoginPage]);

  if (loading || status === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background px-6 text-center text-sm">
        <p className="text-destructive">We couldn’t verify your sign-in security level.</p>
        <Link to="/login" className="text-primary hover:underline">Return to sign in</Link>
      </div>
    );
  }

  if (status === 'required') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}`, requireMfa: true }}
      />
    );
  }

  return <>{children}</>;
};

export default MfaGate;
