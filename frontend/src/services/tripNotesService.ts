import { protectedApiClient } from './api';
import type { ApiResponse } from '../types';
import type { TripAttachmentRecord, TripNoteRecord } from '../types/trips';

export const tripNotesService = {
  async listNotes(tripId: string): Promise<TripNoteRecord[]> {
    const resp = await protectedApiClient.get<ApiResponse<TripNoteRecord[]>>(
      `/trips/${encodeURIComponent(tripId)}/notes`
    );
    return resp.data.data || [];
  },

  async createNote(
    tripId: string,
    payload: { title: string; content: string; note_type: string }
  ): Promise<TripNoteRecord> {
    const resp = await protectedApiClient.post<ApiResponse<TripNoteRecord>>(
      `/trips/${encodeURIComponent(tripId)}/notes`,
      payload
    );
    return resp.data.data;
  },

  async deleteNote(tripId: string, noteId: string): Promise<void> {
    await protectedApiClient.delete(
      `/trips/${encodeURIComponent(tripId)}/notes/${encodeURIComponent(noteId)}`
    );
  },

  async uploadAttachment(
    tripId: string,
    file: File,
    attachmentType = 'document'
  ): Promise<TripAttachmentRecord> {
    const form = new FormData();
    form.append('file', file);
    form.append('attachment_type', attachmentType);
    const resp = await protectedApiClient.post<ApiResponse<TripAttachmentRecord>>(
      `/trips/${encodeURIComponent(tripId)}/attachments`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return resp.data.data;
  },

  async getDownloadUrl(tripId: string, attachmentId: string): Promise<string> {
    const resp = await protectedApiClient.get<ApiResponse<{ url: string }>>(
      `/trips/${encodeURIComponent(tripId)}/attachments/${encodeURIComponent(
        attachmentId
      )}/download`
    );
    return resp.data.data.url;
  },

  async deleteAttachment(tripId: string, attachmentId: string): Promise<void> {
    await protectedApiClient.delete(
      `/trips/${encodeURIComponent(tripId)}/attachments/${encodeURIComponent(
        attachmentId
      )}`
    );
  },
};
