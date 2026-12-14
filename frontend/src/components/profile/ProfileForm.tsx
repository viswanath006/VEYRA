import React, { useEffect, useState } from 'react';
import { Edit3, LogOut, Mail, Save, User, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';

export const ProfileForm: React.FC = () => {
  const { user, profile, updateProfile, signOut } = useAuth();
  const navigate = useNavigate();

  const initialFullName =
    profile?.full_name?.trim() ||
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    '';

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(initialFullName);
  const [error, setError] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(initialFullName);
  }, [initialFullName]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fullName.trim();
    if (trimmed.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const result = await updateProfile(trimmed);
      if (result.success) {
        toast.success(result.message);
        setIsEditing(false);
        setError(undefined);
      } else {
        toast.error(result.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFullName(initialFullName);
    setError(undefined);
    setIsEditing(false);
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out safely.');
    navigate('/', { replace: true });
  };

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-6 sm:p-8 shadow-xs space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E8E6DF] pb-4">
        <div>
          <h3 className="font-serif text-xl font-semibold text-[#20231F]">
            Account Details
          </h3>
          <p className="mt-1 text-xs text-[#777A72]">
            Manage your personal display name and active session.
          </p>
        </div>

        {!isEditing && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(true)}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Profile
          </Button>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Full Name */}
        <div>
          <label
            htmlFor="profile-fullname"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
          >
            <User className="h-3.5 w-3.5 text-[#8B9B78]" />
            Full Name
          </label>
          <input
            id="profile-fullname"
            type="text"
            disabled={!isEditing || saving}
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (error) setError(undefined);
            }}
            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm transition-colors focus:outline-none ${
              isEditing
                ? 'border-[#8B9B78] bg-white text-[#20231F]'
                : 'border-[#E8E6DF] bg-[#FAF9F6] text-[#20231F] cursor-default'
            }`}
          />
          {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>

        {/* Registered Email (read-only) */}
        <div>
          <label
            htmlFor="profile-email"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
          >
            <Mail className="h-3.5 w-3.5 text-[#8B9B78]" />
            Registered Email
          </label>
          <input
            id="profile-email"
            type="email"
            readOnly
            disabled
            value={user?.email || ''}
            className="w-full rounded-xl border border-[#E8E6DF] bg-[#F0EEE8]/60 px-3.5 py-2.5 text-sm text-[#777A72] cursor-not-allowed"
          />
          <p className="mt-1 text-[11px] text-[#777A72]">
            Your email address is used for sign-in and account recovery and
            cannot be edited directly here.
          </p>
        </div>

        {isEditing && (
          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" variant="primary" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={handleCancel}
            >
              <X className="h-4 w-4" />
              Cancel Changes
            </Button>
          </div>
        )}
      </form>

      {/* Sign Out Section */}
      <div className="border-t border-[#E8E6DF] pt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#20231F]">Session</p>
          <p className="text-xs text-[#777A72]">
            Sign out of your VEYRA account on this browser.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );
};
