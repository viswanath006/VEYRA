import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Mail, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { validateEmail } from '../utils/validation';

export const ForgotPasswordPage: React.FC = () => {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    setSubmitting(true);
    try {
      const result = await requestPasswordReset(email);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      setSubmitted(true);
      toast.success('Recovery instructions sent.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-7 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
          Reset your password
        </h1>
        <p className="mt-2 text-sm text-[#777A72]">
          Enter the email associated with your account and we&apos;ll send a
          recovery link.
        </p>
      </div>

      {submitted ? (
        <div className="rounded-2xl border border-[#E8E6DF] bg-white p-7 shadow-xs text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF0E5] text-[#5C6B4B]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-semibold text-[#20231F]">
            Check your inbox
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#777A72]">
            If an account exists for{' '}
            <strong className="text-[#20231F]">{email.trim()}</strong>, we have
            sent a password recovery link. Please follow the link in the email
            to choose a new password.
          </p>
          <div className="mt-6">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#20231F] hover:text-[#8B9B78]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Sign In
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-[#E8E6DF] bg-white p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div>
            <label
              htmlFor="forgot-email"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
            >
              <Mail className="h-3.5 w-3.5 text-[#8B9B78]" />
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(undefined);
              }}
              placeholder="you@example.com"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#20231F] bg-[#FAF9F6] focus:bg-white focus:outline-none ${
                error
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-[#E8E6DF] focus:border-[#8B9B78]'
              }`}
            />
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Sending Link...' : 'Send Recovery Link'}
          </Button>

          <div className="text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777A72] hover:text-[#20231F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </div>
  );
};
