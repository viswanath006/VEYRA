import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { authService } from '../services/authService';
import { isSupabaseConfigured, supabase } from '../services/supabase';
import type {
  AuthActionResult,
  AuthContextValue,
  SignInPayload,
  SignUpPayload,
} from '../types/auth';
import type { Profile } from '../types/profile';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    // 1. Restore existing session on startup
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setAuthLoading(false);
      });

    // 2. Monitor auth state changes synchronously (no DB calls inside callback)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (!nextSession?.user) {
        setProfile(null);
      }
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Fetch profile in a separate effect to avoid deadlocks inside onAuthStateChange
  const refreshProfile = useCallback(async () => {
    if (!user?.id) {
      setProfile(null);
      return;
    }
    const fetched = await authService.fetchProfile(user.id);
    setProfile(fetched);
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setProfile(null);
      return;
    }

    authService.fetchProfile(user.id).then((fetched) => {
      if (active) setProfile(fetched);
    });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const signUp = useCallback(async (payload: SignUpPayload): Promise<AuthActionResult> => {
    return authService.signUp(payload);
  }, []);

  const signIn = useCallback(async (payload: SignInPayload): Promise<AuthActionResult> => {
    return authService.signIn(payload);
  }, []);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const updateProfile = useCallback(
    async (fullName: string): Promise<AuthActionResult> => {
      if (!user?.id) {
        return { success: false, message: 'You must be signed in to update your profile.' };
      }
      const result = await authService.updateProfile(user.id, fullName);
      if (result.success) {
        await refreshProfile();
      }
      return result;
    },
    [user?.id, refreshProfile]
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    return authService.requestPasswordReset(email);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    return authService.updatePassword(newPassword);
  }, []);

  const resendVerificationEmail = useCallback(async (email: string) => {
    return authService.resendVerificationEmail(email);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      isAuthenticated: Boolean(session && user),
      authLoading,
      isSupabaseReady: isSupabaseConfigured,
      signUp,
      signIn,
      signOut,
      updateProfile,
      requestPasswordReset,
      updatePassword,
      resendVerificationEmail,
      refreshProfile,
    }),
    [
      user,
      session,
      profile,
      authLoading,
      signUp,
      signIn,
      signOut,
      updateProfile,
      requestPasswordReset,
      updatePassword,
      resendVerificationEmail,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
