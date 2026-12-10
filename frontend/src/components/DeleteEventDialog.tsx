import { useState } from 'react';
import type { EventItem } from '../types/api.ts';
import { ModalDialog } from './ModalDialog.tsx';

interface DeleteEventDialogProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirm: (eventId: string) => Promise<void>;
}

export function DeleteEventDialog({ event, onClose, onConfirm }: DeleteEventDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!event) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id);
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to delete event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={event !== null}
      title="Delete Event?"
      onClose={() => {
        setErrorMsg(null);
        onClose();
      }}
    >
      {event && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-slate-600">
            Are you sure you want to permanently delete{' '}
            <strong className="text-slate-900">{event.name}</strong> ({event.eventCode})? This will
            also remove any associated booking records.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirm()}
              className="min-h-11 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-red-700 disabled:opacity-60"
            >
              {submitting ? 'Deleting...' : 'Confirm Delete'}
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
