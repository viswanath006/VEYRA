import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthLoading } from '../components/auth/AuthLoading';
import { Button } from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../services/supabase';
import { evaluatePasswordStrength } from '../utils/validation';

export const ResetPasswordPage: React.FC = () => {
  const { updatePassword, signOut } = useAuth();
  const navigate = useNavigate();

  const [checkingLink, setCheckingLink] = useState(true);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    password?: string;
    confirmPassword?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    async function validateRecoverySession() {
      if (!isSupabaseConfigured || !supabase) {
        setLinkError('Authentication service is not configured.');
        setCheckingLink(false);
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

      const urlError =
        params.get('error_description') ||
        hashParams.get('error_description') ||
        params.get('error') ||
        hashParams.get('error');

      if (urlError) {
        setLinkError(
          'This password recovery link is invalid or has expired. Please request a new one.'
        );
        setCheckingLink(false);
        return;
      }

      const code = params.get('code');
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setLinkError(
            'This password recovery link is invalid or has expired. Please request a new one.'
          );
          setCheckingLink(false);
          return;
        }
      }

      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setLinkError(
          'No active recovery session was found. Your reset link may have expired.'
        );
      }
      setCheckingLink(false);
    }

    validateRecoverySession();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const strength = evaluatePasswordStrength(password);
    const nextErrors: { password?: string; confirmPassword?: string } = {};

    if (strength.error) nextErrors.password = strength.error;
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your new password.';
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await updatePassword(password);
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      await signOut();
      navigate('/login', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingLink) {
    return <AuthLoading message="Validating your recovery link..." />;
  }

  if (linkError) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-[#E8E6DF] bg-white p-7 shadow-xs text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-semibold text-[#20231F]">
            Recovery link expired
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#777A72]">
            {linkError}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link to="/forgot-password">
              <Button variant="primary" className="w-full">
                Request a New Link
              </Button>
            </Link>
            <Link
              to="/login"
              className="text-xs font-medium text-[#777A72] hover:text-[#20231F]"
            >
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-7 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
          Choose a new password
        </h1>
        <p className="mt-2 text-sm text-[#777A72]">
          Create a strong password for your VEYRA account.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-[#E8E6DF] bg-white p-6 sm:p-8 shadow-xs space-y-5"
      >
        <div>
          <label
            htmlFor="reset-password"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
          >
            <Lock className="h-3.5 w-3.5 text-[#8B9B78]" />
            New Password
          </label>
          <div className="relative">
            <input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors({ ...fieldErrors, password: undefined });
                }
              }}
              placeholder="At least 8 characters"
              className={`w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm text-[#20231F] bg-[#FAF9F6] focus:bg-white focus:outline-none ${
                fieldErrors.password
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-[#E8E6DF] focus:border-[#8B9B78]'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777A72] hover:text-[#20231F] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="reset-confirm-password"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
          >
            <Lock className="h-3.5 w-3.5 text-[#8B9B78]" />
            Confirm New Password
          </label>
          <div className="relative">
            <input
              id="reset-confirm-password"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors({ ...fieldErrors, confirmPassword: undefined });
                }
              }}
              placeholder="Re-enter your new password"
              className={`w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm text-[#20231F] bg-[#FAF9F6] focus:bg-white focus:outline-none ${
                fieldErrors.confirmPassword
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-[#E8E6DF] focus:border-[#8B9B78]'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((p) => !p)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777A72] hover:text-[#20231F] cursor-pointer"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={submitting}
          className="w-full"
        >
          {submitting ? 'Updating Password...' : 'Update Password'}
          {!submitting && <ArrowRight className="h-4 w-4" />}
        </Button>
      </form>
    </div>
  );
};
