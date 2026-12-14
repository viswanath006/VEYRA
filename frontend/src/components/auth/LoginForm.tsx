import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, RefreshCw } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { validateEmail } from '../../utils/validation';
import { Button } from '../common/Button';

interface LoginErrors {
  email?: string;
  password?: string;
}

export const LoginForm: React.FC = () => {
  const { signIn, resendVerificationEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: { pathname?: string } } | null;
  const destination = state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);

  const validate = (): boolean => {
    const next: LoginErrors = {};
    const emailErr = validateEmail(email);
    if (emailErr) next.email = emailErr;
    if (!password) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!validate()) {
      toast.error('Please enter a valid email and password.');
      return;
    }

    setSubmitting(true);
    setNeedsVerification(false);
    try {
      const result = await signIn({ email, password, rememberMe });
      if (!result.success) {
        if (result.requiresEmailVerification) {
          setNeedsVerification(true);
        }
        toast.error(result.message);
        return;
      }

      toast.success('Welcome back to VEYRA.');
      navigate(destination, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim() || resending) return;
    setResending(true);
    try {
      const res = await resendVerificationEmail(email.trim());
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-[#E8E6DF] bg-white p-6 sm:p-8 shadow-xs space-y-5"
    >
      {/* Email */}
      <div>
        <label
          htmlFor="login-email"
          className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
        >
          <Mail className="h-3.5 w-3.5 text-[#8B9B78]" />
          Email Address
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors({ ...errors, email: undefined });
          }}
          placeholder="you@example.com"
          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#20231F] bg-[#FAF9F6] focus:bg-white focus:outline-none ${
            errors.email
              ? 'border-red-400 focus:border-red-500'
              : 'border-[#E8E6DF] focus:border-[#8B9B78]'
          }`}
        />
        {errors.email && (
          <p className="mt-1 text-xs text-red-600">{errors.email}</p>
        )}
      </div>

      {/* Password */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="login-password"
            className="flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
          >
            <Lock className="h-3.5 w-3.5 text-[#8B9B78]" />
            Password
          </label>
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-[#777A72] hover:text-[#20231F] transition-colors"
          >
            Forgot password?
          </Link>
        </div>

        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors({ ...errors, password: undefined });
            }}
            placeholder="Enter your password"
            className={`w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm text-[#20231F] bg-[#FAF9F6] focus:bg-white focus:outline-none ${
              errors.password
                ? 'border-red-400 focus:border-red-500'
                : 'border-[#E8E6DF] focus:border-[#8B9B78]'
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777A72] hover:text-[#20231F] cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        {errors.password && (
          <p className="mt-1 text-xs text-red-600">{errors.password}</p>
        )}
      </div>

      {/* Remember Me */}
      <div className="flex items-center justify-between">
        <label className="inline-flex items-center gap-2 text-xs text-[#777A72] cursor-pointer select-none">
          <input
            id="login-remember"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-[#E8E6DF] accent-[#8B9B78]"
          />
          Keep me signed in on this device
        </label>
      </div>

      {/* Unverified email helper */}
      {needsVerification && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
          <p className="font-medium">Email verification required</p>
          <p className="mt-1 text-amber-800">
            Your email address has not been confirmed yet. Check your inbox or
            request a new confirmation link.
          </p>
          <button
            type="button"
            disabled={resending}
            onClick={handleResendVerification}
            className="mt-2 inline-flex items-center gap-1.5 font-semibold text-[#20231F] underline underline-offset-4 hover:text-[#8B9B78] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
            {resending ? 'Sending...' : 'Resend verification email'}
          </button>
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={submitting}
        className="w-full"
      >
        {submitting ? 'Signing In...' : 'Sign In'}
        {!submitting && <ArrowRight className="h-4 w-4" />}
      </Button>

      <p className="text-center text-xs text-[#777A72]">
        New to VEYRA?{' '}
        <Link
          to="/signup"
          className="font-medium text-[#20231F] underline decoration-[#8B9B78] underline-offset-4 hover:text-[#8B9B78]"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
};
