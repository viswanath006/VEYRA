import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { tripNotesService } from '../services/tripNotesService';
import type { TripAttachmentRecord, TripNoteRecord } from '../types/trips';

export function useTripNotes(
  tripId: string,
  initialNotes: TripNoteRecord[] = [],
  initialAttachments: TripAttachmentRecord[] = []
) {
  const [notes, setNotes] = useState<TripNoteRecord[]>(initialNotes);
  const [attachments, setAttachments] =
    useState<TripAttachmentRecord[]>(initialAttachments);

  const addNote = useCallback(
    async (payload: { title: string; content: string; note_type: string }) => {
      const created = await tripNotesService.createNote(tripId, payload);
      setNotes((prev) => [created, ...prev]);
      toast.success('Note saved.');
    },
    [tripId]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      await tripNotesService.deleteNote(tripId, noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      toast('Note deleted.');
    },
    [tripId]
  );

  const uploadAttachment = useCallback(
    async (file: File, type = 'document') => {
      const created = await tripNotesService.uploadAttachment(tripId, file, type);
      setAttachments((prev) => [created, ...prev]);
      toast.success('Document uploaded securely.');
    },
    [tripId]
  );

  const deleteAttachment = useCallback(
    async (attachmentId: string) => {
      await tripNotesService.deleteAttachment(tripId, attachmentId);
      setAttachments((prev) => prev.filter((a) => a.id !== attachmentId));
      toast('Document deleted.');
    },
    [tripId]
  );

  return {
    notes,
    setNotes,
    attachments,
    setAttachments,
    addNote,
    deleteNote,
    uploadAttachment,
    deleteAttachment,
  };
}
