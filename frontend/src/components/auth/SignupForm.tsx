import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  User,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { evaluatePasswordStrength, validateEmail } from '../../utils/validation';
import { Button } from '../common/Button';

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export const SignupForm: React.FC = () => {
  const { signUp, resendVerificationEmail } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  // Post-signup verification confirmation state
  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(
    null
  );
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const passwordStrength = evaluatePasswordStrength(password);

  const validate = (): boolean => {
    const next: FieldErrors = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name (at least 2 characters).';
    }

    const emailErr = validateEmail(email);
    if (emailErr) next.email = emailErr;

    if (passwordStrength.error) {
      next.password = passwordStrength.error;
    }

    if (!confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!validate()) {
      toast.error('Please review the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp({ fullName, email, password });
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setVerificationSentTo(email.trim());
      setResendCooldown(60);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!verificationSentTo || resendCooldown > 0 || resending) return;
    setResending(true);
    try {
      const result = await resendVerificationEmail(verificationSentTo);
      if (result.success) {
        toast.success(result.message);
        setResendCooldown(60);
      } else {
        toast.error(result.message);
      }
    } finally {
      setResending(false);
    }
  };

  if (verificationSentTo) {
    return (
      <div className="rounded-2xl border border-[#E8E6DF] bg-white p-7 sm:p-9 shadow-xs text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF0E5] text-[#5C6B4B]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-serif text-2xl font-semibold text-[#20231F]">
          Verify your email
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-[#777A72]">
          We sent a verification link to{' '}
          <strong className="text-[#20231F]">{verificationSentTo}</strong>.
          Open the email and click the confirmation link to activate your VEYRA
          account.
        </p>

        <div className="mt-5 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-4 text-left text-xs text-[#777A72] space-y-1.5">
          <p className="font-medium text-[#20231F]">Next steps:</p>
          <p>1. Check your inbox (and spam or promotions folder).</p>
          <p>2. Click the verification link to confirm your address.</p>
          <p>3. You will be redirected back to VEYRA automatically.</p>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={resendCooldown > 0 || resending}
            onClick={handleResend}
            className="w-full"
          >
            <RefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
            {resendCooldown > 0
              ? `Resend verification email (${resendCooldown}s)`
              : 'Resend verification email'}
          </Button>
          <Link
            to="/login"
            className="text-xs font-medium text-[#777A72] hover:text-[#20231F] transition-colors"
          >
            Back to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-[#E8E6DF] bg-white p-6 sm:p-8 shadow-xs space-y-5"
    >
      {/* Full Name */}
      <div>
        <label
          htmlFor="signup-fullname"
          className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
        >
          <User className="h-3.5 w-3.5 text-[#8B9B78]" />
          Full Name
        </label>
        <input
          id="signup-fullname"
          name="fullName"
          type="text"
          autoComplete="name"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (errors.fullName) setErrors({ ...errors, fullName: undefined });
          }}
          placeholder="Elena Vance"
          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#20231F] bg-[#FAF9F6] focus:bg-white focus:outline-none ${
            errors.fullName
              ? 'border-red-400 focus:border-red-500'
              : 'border-[#E8E6DF] focus:border-[#8B9B78]'
          }`}
        />
        {errors.fullName && (
          <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>
        )}
      </div>

      {/* Email */}
      <div>
        <label
          htmlFor="signup-email"
          className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
        >
          <Mail className="h-3.5 w-3.5 text-[#8B9B78]" />
          Email Address
        </label>
        <input
          id="signup-email"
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
        <label
          htmlFor="signup-password"
          className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
        >
          <Lock className="h-3.5 w-3.5 text-[#8B9B78]" />
          Password
        </label>
        <div className="relative">
          <input
            id="signup-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors({ ...errors, password: undefined });
            }}
            placeholder="At least 8 characters"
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

        {password && (
          <div className="mt-2 flex items-center justify-between text-[11px]">
            <div className="flex flex-1 gap-1.5 mr-3">
              {[1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    passwordStrength.score >= level
                      ? passwordStrength.score >= 3
                        ? 'bg-[#8B9B78]'
                        : 'bg-amber-400'
                      : 'bg-[#E8E6DF]'
                  }`}
                />
              ))}
            </div>
            <span className="text-[#777A72]">{passwordStrength.label}</span>
          </div>
        )}

        {errors.password && (
          <p className="mt-1 text-xs text-red-600">{errors.password}</p>
        )}
      </div>

      {/* Confirm Password */}
      <div>
        <label
          htmlFor="signup-confirm-password"
          className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
        >
          <Lock className="h-3.5 w-3.5 text-[#8B9B78]" />
          Confirm Password
        </label>
        <div className="relative">
          <input
            id="signup-confirm-password"
            name="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) {
                setErrors({ ...errors, confirmPassword: undefined });
              }
            }}
            placeholder="Re-enter your password"
            className={`w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm text-[#20231F] bg-[#FAF9F6] focus:bg-white focus:outline-none ${
              errors.confirmPassword
                ? 'border-red-400 focus:border-red-500'
                : 'border-[#E8E6DF] focus:border-[#8B9B78]'
            }`}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={
              showConfirmPassword
                ? 'Hide confirm password'
                : 'Show confirm password'
            }
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777A72] hover:text-[#20231F] cursor-pointer"
          >
            {showConfirmPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        {errors.confirmPassword && (
          <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
        )}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={submitting}
        className="w-full"
      >
        {submitting ? 'Creating Account...' : 'Create Account'}
        {!submitting && <ArrowRight className="h-4 w-4" />}
      </Button>

      <p className="text-center text-xs text-[#777A72]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-[#20231F] underline decoration-[#8B9B78] underline-offset-4 hover:text-[#8B9B78]"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
};
