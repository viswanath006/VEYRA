import React, { useState } from 'react';
import { Download, FileText, ShieldAlert, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { tripNotesService } from '../../services/tripNotesService';
import type { TripAttachmentRecord } from '../../types/trips';

interface AttachmentUploaderProps {
  tripId: string;
  attachments: TripAttachmentRecord[];
  onUpload: (file: File, type: string) => Promise<void>;
  onDelete: (attachmentId: string) => Promise<void>;
}

export const AttachmentUploader: React.FC<AttachmentUploaderProps> = ({
  tripId,
  attachments,
  onUpload,
  onDelete,
}) => {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File exceeds 5 MB limit.');
      return;
    }
    setUploading(true);
    try {
      await onUpload(file, 'document');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDownload = async (attId: string) => {
    try {
      const url = await tripNotesService.getDownloadUrl(tripId, attId);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to generate download link.'
      );
    }
  };

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-lg font-semibold text-[#20231F]">
            Private Trip Documents
          </h3>
          <p className="text-xs text-[#777A72]">
            PDF, JPEG, PNG, or WEBP up to 5 MB. Stored in a private bucket.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 rounded-full bg-[#20231F] px-4 py-2 text-xs font-medium text-[#FAF9F6] hover:bg-[#353A33] cursor-pointer">
          <Upload className="h-3.5 w-3.5" />
          {uploading ? 'Uploading...' : 'Upload Document'}
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            disabled={uploading}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <span>
          Privacy notice: Avoid uploading sensitive identity documents (such as
          passports or government IDs) unless strictly necessary. Documents are
          never exposed through trip sharing links.
        </span>
      </div>

      {attachments.length === 0 ? (
        <p className="text-xs text-[#777A72]">No documents uploaded yet.</p>
      ) : (
        <div className="divide-y divide-[#E8E6DF] rounded-xl border border-[#E8E6DF]">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="h-4 w-4 shrink-0 text-[#8B9B78]" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#20231F]">
                    {att.file_name}
                  </p>
                  <p className="text-[11px] text-[#777A72]">
                    {Math.round(att.file_size_bytes / 1024)} KB ·{' '}
                    {att.content_type}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleDownload(att.id)}
                  aria-label={`Download ${att.file_name}`}
                  className="rounded-full p-1.5 text-[#20231F] hover:bg-[#F0EEE8] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(att.id)}
                  aria-label={`Delete ${att.file_name}`}
                  className="rounded-full p-1.5 text-[#777A72] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
