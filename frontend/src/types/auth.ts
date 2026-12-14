import type { Session, User } from '@supabase/supabase-js';
import type { Profile } from './profile';

export interface SignUpPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface SignInPayload {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthActionResult {
  success: boolean;
  message: string;
  requiresEmailVerification?: boolean;
}

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  isSupabaseReady: boolean;
  signUp: (payload: SignUpPayload) => Promise<AuthActionResult>;
  signIn: (payload: SignInPayload) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  updateProfile: (fullName: string) => Promise<AuthActionResult>;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  resendVerificationEmail: (email: string) => Promise<AuthActionResult>;
  refreshProfile: () => Promise<void>;
}

export interface BackendMeResponse {
  id: string;
  email: string | null;
  full_name: string;
  email_verified: boolean;
  created_at: string | null;
  last_sign_in_at: string | null;
}
