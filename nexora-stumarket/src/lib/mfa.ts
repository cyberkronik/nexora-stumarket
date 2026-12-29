import { supabase } from '@/integrations/supabase/client';

export const createTotpChallenge = async () => {
  const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
  if (factorsError) throw factorsError;

  const factor = factors.totp.find(candidate => candidate.status === 'verified');
  if (!factor) throw new Error('No verified authenticator is configured for this account.');

  const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
    factorId: factor.id,
  });
  if (challengeError) throw challengeError;

  return { factorId: factor.id, challengeId: challenge.id };
};

export const verifyTotpChallenge = async (
  challenge: { factorId: string; challengeId: string },
  code: string,
) => {
  const { error } = await supabase.auth.mfa.verify({
    factorId: challenge.factorId,
    challengeId: challenge.challengeId,
    code,
  });
  if (error) throw error;
};
