import React from 'react';
import { Lock, Sparkles, X, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './Button';

interface AuthPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthPreviewModal: React.FC<AuthPreviewModalProps> = ({
  isOpen,
  onClose,
}) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#20231F]/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[#E8E6DF] bg-white p-7 shadow-xl">
        <button
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 rounded-full p-2 text-[#777A72] hover:bg-[#F0EEE8] hover:text-[#20231F] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#EBF0E5] text-[#5C6B4B]">
          <Lock className="h-5 w-5" />
        </div>

        <h2
          id="auth-modal-title"
          className="font-serif text-2xl font-semibold text-[#20231F]"
        >
          Account Sign In
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#777A72]">
          Supabase authentication and personal cloud sync are scheduled for{' '}
          <span className="font-medium text-[#20231F]">Phase 2</span>. You can
          explore the full My Trips dashboard right now using our curated sample
          workspace.
        </p>

        <div className="mt-5 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-4 text-xs text-[#777A72] space-y-1.5">
          <div className="flex items-center gap-2 font-medium text-[#20231F]">
            <Sparkles className="h-3.5 w-3.5 text-[#8B9B78]" />
            Coming in Phase 2
          </div>
          <p>• Passwordless &amp; OAuth sign-in via Supabase Auth</p>
          <p>• Saved trips, AI itineraries &amp; cross-device sync</p>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              onClose();
              navigate('/dashboard');
            }}
          >
            Open My Trips Demo
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" className="w-full sm:w-auto" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
