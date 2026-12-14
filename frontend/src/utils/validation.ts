export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
  return undefined;
}

export interface PasswordStrength {
  score: number; // 0 to 4
  label: 'Too weak' | 'Weak' | 'Fair' | 'Strong';
  error?: string;
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return { score: 0, label: 'Too weak', error: 'Password is required.' };
  }
  if (password.length < 8) {
    return {
      score: 1,
      label: 'Too weak',
      error: 'Password must be at least 8 characters long.',
    };
  }

  let score = 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score < 3) {
    return {
      score,
      label: 'Weak',
      error:
        'Use a mix of uppercase, lowercase, and at least one number or symbol.',
    };
  }

  return {
    score,
    label: score === 4 ? 'Strong' : 'Fair',
  };
}
