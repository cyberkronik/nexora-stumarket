import { describe, expect, it } from 'vitest';
import { requiresSecondFactor } from './mfaAssurance';

describe('MFA assurance gating', () => {
  it('requires a challenge for an enrolled account at aal1', () => {
    expect(requiresSecondFactor('aal1', 'aal2')).toBe(true);
  });

  it('does not challenge sessions already at aal2 or accounts without MFA', () => {
    expect(requiresSecondFactor('aal2', 'aal2')).toBe(false);
    expect(requiresSecondFactor('aal1', 'aal1')).toBe(false);
    expect(requiresSecondFactor(null, null)).toBe(false);
  });
});
