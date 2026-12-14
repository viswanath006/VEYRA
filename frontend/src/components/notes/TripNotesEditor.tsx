import React, { useState } from 'react';
import { Plus, StickyNote, Trash2 } from 'lucide-react';
import type { TripNoteRecord } from '../../types/trips';
import { Button } from '../common/Button';

interface TripNotesEditorProps {
  notes: TripNoteRecord[];
  onAdd: (payload: { title: string; content: string; note_type: string }) => Promise<void>;
  onDelete: (noteId: string) => Promise<void>;
}

const NOTE_TYPES = [
  'general',
  'restaurant',
  'accommodation',
  'transport',
  'reminder',
  'observation',
];

export const TripNotesEditor: React.FC<TripNotesEditorProps> = ({
  notes,
  onAdd,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [noteType, setNoteType] = useState('general');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await onAdd({
        title: title.trim(),
        content: content.trim(),
        note_type: noteType,
      });
      setTitle('');
      setContent('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <StickyNote className="h-4.5 w-4.5 text-[#8B9B78]" />
          <h3 className="font-serif text-lg font-semibold text-[#20231F]">
            Add Travel Note
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title (e.g. Check-in instructions)"
            className="sm:col-span-2 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:outline-none"
          />

          <select
            value={noteType}
            onChange={(e) => setNoteType(e.target.value)}
            className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] capitalize focus:border-[#8B9B78] focus:outline-none"
          >
            {NOTE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your notes, reminders, or local tips..."
          className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:outline-none"
        />

        <Button type="submit" variant="primary" size="sm" disabled={saving}>
          <Plus className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : 'Save Note'}
        </Button>
      </form>

      {notes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E8E6DF] bg-white p-8 text-center text-xs text-[#777A72]">
          No personal notes added for this trip yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {notes.map((n) => (
            <div
              key={n.id}
              className="rounded-2xl border border-[#E8E6DF] bg-white p-4 shadow-xs space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-[#EBF0E5] px-2.5 py-0.5 text-[10px] font-medium capitalize text-[#5C6B4B]">
                    {n.note_type}
                  </span>
                  <h4 className="mt-1.5 font-serif text-base font-semibold text-[#20231F]">
                    {n.title}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => onDelete(n.id)}
                  aria-label={`Delete ${n.title}`}
                  className="rounded-full p-1 text-[#777A72] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {n.content && (
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#777A72]">
                  {n.content}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
