import React from 'react';
import { Calendar, CheckCircle2, Mail, ShieldAlert, UserCheck } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import type { Profile } from '../../types/profile';

interface ProfileCardProps {
  user: User;
  profile: Profile | null;
}

export function getInitials(name?: string, email?: string): string {
  const source = name?.trim() || email?.split('@')[0] || 'V';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export const ProfileCard: React.FC<ProfileCardProps> = ({ user, profile }) => {
  const displayName =
    profile?.full_name?.trim() ||
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    'VEYRA Traveller';

  const isVerified = Boolean(user.email_confirmed_at);
  const createdDate = new Date(
    profile?.created_at || user.created_at
  ).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-6 sm:p-8 shadow-xs">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#20231F] font-serif text-xl font-semibold text-[#FAF9F6]">
          {getInitials(displayName, user.email)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-serif text-2xl font-semibold text-[#20231F] truncate">
              {displayName}
            </h2>
            {isVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF0E5] px-2.5 py-0.5 text-xs font-medium text-[#5C6B4B]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified Email
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
                <ShieldAlert className="h-3.5 w-3.5" />
                Unverified Email
              </span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-[#777A72]">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-[#8B9B78]" />
              {user.email}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#8B9B78]" />
              Member since {createdDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-[#8B9B78]" />
              Account ID: {user.id.slice(0, 8)}...
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
