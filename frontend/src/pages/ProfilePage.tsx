import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProfileCard } from '../components/profile/ProfileCard';
import { ProfileForm } from '../components/profile/ProfileForm';
import { useAuth } from '../context/AuthContext';

export const ProfilePage: React.FC = () => {
  const { user, profile } = useAuth();

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mb-8">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777A72] hover:text-[#20231F] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
          Profile &amp; Account
        </h1>
        <p className="mt-2 text-sm text-[#777A72]">
          Review your verified account details and keep your traveller profile
          up to date.
        </p>
      </div>

      <div className="space-y-6">
        <ProfileCard user={user} profile={profile} />
        <ProfileForm />
      </div>
    </div>
  );
};
