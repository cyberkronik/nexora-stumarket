export type MfaAssuranceLevel = 'aal1' | 'aal2' | null;

export const requiresSecondFactor = (
  currentLevel: MfaAssuranceLevel,
  nextLevel: MfaAssuranceLevel,
) => nextLevel === 'aal2' && currentLevel !== 'aal2';
