import React, { useEffect, useState } from 'react';
import { Copy, Link2, ShieldAlert, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { tripSharingService } from '../../services/tripSharingService';
import type { ShareLinkRecord } from '../../types/trips';
import { Button } from '../common/Button';

interface ShareTripDialogProps {
  tripId: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ShareTripDialog: React.FC<ShareTripDialogProps> = ({
  tripId,
  isOpen,
  onClose,
}) => {
  const [includeItinerary, setIncludeItinerary] = useState(true);
  const [includeBudget, setIncludeBudget] = useState(false);
  const [includeNotes, setIncludeNotes] = useState(false);
  const [creating, setCreating] = useState(false);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [links, setLinks] = useState<ShareLinkRecord[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    tripSharingService
      .listLinks(tripId)
      .then(setLinks)
      .catch(() => setLinks([]));
  }, [isOpen, tripId]);

  if (!isOpen) return null;

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await tripSharingService.createLink(tripId, {
        include_itinerary: includeItinerary,
        include_budget: includeBudget,
        include_notes: includeNotes,
        expires_in_hours: 72,
      });
      const url = `${window.location.origin}/shared/trip/${res.share_token}`;
      setGeneratedUrl(url);
      setLinks((prev) => [res.share, ...prev]);
      toast.success('Read-only share link created.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to create share link.'
      );
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (shareId: string) => {
    try {
      const updated = await tripSharingService.revokeLink(tripId, shareId);
      setLinks((prev) => prev.map((l) => (l.id === shareId ? updated : l)));
      toast('Share link revoked.');
    } catch {
      toast.error('Unable to revoke link.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#20231F]/45 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-[#E8E6DF] bg-white p-6 shadow-xl space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share dialog"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#777A72] hover:bg-[#F0EEE8] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <Link2 className="h-5 w-5 text-[#8B9B78]" />
          <h3 className="font-serif text-xl font-semibold text-[#20231F]">
            Share Trip (Read-Only)
          </h3>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Anyone with this link can view the selected sections until it
            expires or is revoked. Private documents and your email are never
            shared.
          </span>
        </div>

        <div className="space-y-2 text-xs text-[#20231F]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeItinerary}
              onChange={(e) => setIncludeItinerary(e.target.checked)}
              className="h-4 w-4 accent-[#8B9B78]"
            />
            Include Itinerary Schedule
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeBudget}
              onChange={(e) => setIncludeBudget(e.target.checked)}
              className="h-4 w-4 accent-[#8B9B78]"
            />
            Include Budget Target
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeNotes}
              onChange={(e) => setIncludeNotes(e.target.checked)}
              className="h-4 w-4 accent-[#8B9B78]"
            />
            Include Personal Travel Notes
          </label>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={creating}
          onClick={handleCreate}
        >
          {creating ? 'Generating...' : 'Generate 72-Hour Share Link'}
        </Button>

        {generatedUrl && (
          <div className="flex items-center gap-2 rounded-xl border border-[#8B9B78]/50 bg-[#EBF0E5]/50 p-3 text-xs">
            <input
              type="text"
              readOnly
              value={generatedUrl}
              className="flex-1 bg-transparent text-[#20231F] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(generatedUrl);
                toast.success('Copied share link!');
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-medium text-[#20231F] border border-[#E8E6DF] cursor-pointer"
            >
              <Copy className="h-3 w-3" />
              Copy
            </button>
          </div>
        )}

        {links.length > 0 && (
          <div className="border-t border-[#E8E6DF] pt-3 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#777A72]">
              Existing Share Links
            </p>
            <div className="max-h-36 overflow-y-auto space-y-1.5 text-xs">
              {links.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between rounded-lg border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2"
                >
                  <span className="text-[#20231F]">
                    {l.revoked_at ? 'Revoked' : 'Active'} ·{' '}
                    {new Date(l.created_at).toLocaleDateString()}
                  </span>
                  {!l.revoked_at && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(l.id)}
                      className="inline-flex items-center gap-1 text-red-600 hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
