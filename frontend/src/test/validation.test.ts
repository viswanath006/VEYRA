import { describe, expect, it } from 'vitest';
import { evaluatePasswordStrength, validateEmail } from '../utils/validation';

describe('validation utilities', () => {
  it('validates email addresses accurately', () => {
    expect(validateEmail('')).toBe('Email address is required.');
    expect(validateEmail('not-an-email')).toBe('Please enter a valid email address.');
    expect(validateEmail('traveller@veyra.travel')).toBeUndefined();
  });

  it('evaluates password strength requirements', () => {
    expect(evaluatePasswordStrength('').score).toBe(0);
    expect(evaluatePasswordStrength('short').label).toBe('Too weak');
    expect(evaluatePasswordStrength('alllowercase1').error).toBeDefined();
    expect(evaluatePasswordStrength('Veyra2026!').label).toBe('Strong');
    expect(evaluatePasswordStrength('Veyra2026!').error).toBeUndefined();
  });
});
