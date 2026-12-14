import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLoading } from '../components/auth/AuthLoading';
import { Button } from '../components/common/Button';
import { isSupabaseConfigured, supabase } from '../services/supabase';

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const processedRef = useRef(false);

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    async function handleCallback() {
      if (!isSupabaseConfigured || !supabase) {
        setErrorMessage('Authentication service is not configured.');
        setStatus('error');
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
        setErrorMessage(
          'This verification link is invalid or has expired. Please request a new confirmation email.'
        );
        setStatus('error');
        return;
      }

      const code = params.get('code');
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setErrorMessage(
            'Unable to complete email verification. The link may have already been used or expired.'
          );
          setStatus('error');
          return;
        }
      }

      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setStatus('success');
      } else {
        setErrorMessage(
          'Verification could not be confirmed. Please sign in or request a new link.'
        );
        setStatus('error');
      }
    }

    handleCallback();
  }, []);

  if (status === 'loading') {
    return <AuthLoading message="Completing email verification..." />;
  }

  if (status === 'error') {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-[#E8E6DF] bg-white p-7 shadow-xs text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-semibold text-[#20231F]">
            Verification incomplete
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#777A72]">
            {errorMessage}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link to="/login">
              <Button variant="primary" className="w-full">
                Go to Sign In
              </Button>
            </Link>
            <Link
              to="/signup"
              className="text-xs font-medium text-[#777A72] hover:text-[#20231F]"
            >
              Create a new account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-[#E8E6DF] bg-white p-7 sm:p-9 shadow-xs text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF0E5] text-[#5C6B4B]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-[#20231F]">
          Email verified
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#777A72]">
          Your VEYRA account is now active. Welcome aboard.
        </p>
        <div className="mt-6">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => navigate('/dashboard', { replace: true })}
          >
            Continue to Dashboard
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
