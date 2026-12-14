import React from 'react';
import { Sparkles } from 'lucide-react';
import { SignupForm } from '../components/auth/SignupForm';

export const SignupPage: React.FC = () => {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-7 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF0E5] px-3 py-1 text-xs font-medium text-[#5C6B4B]">
          <Sparkles className="h-3.5 w-3.5" />
          Begin with VEYRA
        </span>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-[#777A72]">
          Save destinations, manage your profile, and prepare upcoming journeys.
        </p>
      </div>

      <SignupForm />
    </div>
  );
};
