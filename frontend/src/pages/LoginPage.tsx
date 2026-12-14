import React from 'react';
import { Compass } from 'lucide-react';
import { LoginForm } from '../components/auth/LoginForm';

export const LoginPage: React.FC = () => {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-7 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF0E5] px-3 py-1 text-xs font-medium text-[#5C6B4B]">
          <Compass className="h-3.5 w-3.5" />
          Welcome Back
        </span>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
          Sign in to VEYRA
        </h1>
        <p className="mt-2 text-sm text-[#777A72]">
          Access your dashboard, saved destinations, and traveller profile.
        </p>
      </div>

      <LoginForm />
    </div>
  );
};
