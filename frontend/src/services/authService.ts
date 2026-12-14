import type { AuthError } from '@supabase/supabase-js';
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from './supabase';
import type { AuthActionResult, SignInPayload, SignUpPayload } from '../types/auth';
import type { Profile } from '../types/profile';

function mapAuthError(error: AuthError | Error | unknown): string {
  const rawMessage =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();

  if (rawMessage.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (rawMessage.includes('email not confirmed')) {
    return 'Please verify your email address before signing in. Check your inbox for the confirmation link.';
  }
  if (rawMessage.includes('user already registered') || rawMessage.includes('already been registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (rawMessage.includes('rate limit') || rawMessage.includes('too many requests')) {
    return 'Too many requests. Please wait a moment before trying again.';
  }
  if (rawMessage.includes('same_password') || rawMessage.includes('different from the old password')) {
    return 'Your new password must be different from your current password.';
  }
  if (rawMessage.includes('expired') || rawMessage.includes('invalid')) {
    return 'This link is invalid or has expired. Please request a new one.';
  }
  return 'Unable to complete authentication right now. Please try again.';
}

function notConfiguredResult(): AuthActionResult {
  return {
    success: false,
    message:
      'Supabase authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to frontend/.env.',
  };
}

export const authService = {
  async signUp({ fullName, email, password }: SignUpPayload): Promise<AuthActionResult> {
    if (!isSupabaseConfigured || !supabase) return notConfiguredResult();

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl('/auth/callback'),
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    if (error) {
      return { success: false, message: mapAuthError(error) };
    }

    // Supabase returns a user with empty identities when email already exists (with email enumeration protection)
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        success: false,
        message: 'An account with this email already exists. Try signing in instead.',
      };
    }

    const requiresVerification = !data.session;
    return {
      success: true,
      requiresEmailVerification: requiresVerification,
      message: requiresVerification
        ? 'Account created. Please check your email to verify your address.'
        : 'Account created and signed in.',
    };
  },

  async signIn({ email, password }: SignInPayload): Promise<AuthActionResult> {
    if (!isSupabaseConfigured || !supabase) return notConfiguredResult();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      const isUnverified = error.message.toLowerCase().includes('email not confirmed');
      return {
        success: false,
        requiresEmailVerification: isUnverified,
        message: mapAuthError(error),
      };
    }

    if (!data.session) {
      return {
        success: false,
        message: 'Unable to establish a session. Please try again.',
      };
    }

    return {
      success: true,
      message: 'Signed in successfully.',
    };
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.auth.signOut();
  },

  async resendVerificationEmail(email: string): Promise<AuthActionResult> {
    if (!isSupabaseConfigured || !supabase) return notConfiguredResult();

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: getAuthRedirectUrl('/auth/callback'),
      },
    });

    if (error) {
      return { success: false, message: mapAuthError(error) };
    }

    return {
      success: true,
      message: 'Verification email sent. Please check your inbox and spam folder.',
    };
  },

  async requestPasswordReset(email: string): Promise<AuthActionResult> {
    if (!isSupabaseConfigured || !supabase) return notConfiguredResult();

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getAuthRedirectUrl('/reset-password'),
    });

    if (error) {
      // Only surface rate-limit errors; otherwise return generic message to avoid account enumeration
      if (error.message.toLowerCase().includes('rate limit')) {
        return { success: false, message: mapAuthError(error) };
      }
    }

    return {
      success: true,
      message:
        'If an account exists for that email, a password reset link has been sent.',
    };
  },

  async updatePassword(newPassword: string): Promise<AuthActionResult> {
    if (!isSupabaseConfigured || !supabase) return notConfiguredResult();

    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      return { success: false, message: mapAuthError(error) };
    }

    return {
      success: true,
      message: 'Your password has been updated. Please sign in with your new password.',
    };
  },

  async fetchProfile(userId: string): Promise<Profile | null> {
    if (!isSupabaseConfigured || !supabase) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url, created_at, updated_at')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      return null;
    }

    return data as Profile | null;
  },

  async updateProfile(userId: string, fullName: string): Promise<AuthActionResult> {
    if (!isSupabaseConfigured || !supabase) return notConfiguredResult();

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      return { success: false, message: 'Full name cannot be empty.' };
    }

    const { error } = await supabase
      .from('profiles')
      .update({ full_name: trimmedName })
      .eq('id', userId);

    if (error) {
      return {
        success: false,
        message: 'Unable to update your profile right now. Please try again.',
      };
    }

    return {
      success: true,
      message: 'Profile updated successfully.',
    };
  },
};
