import { useEffect, useState, type FormEvent } from 'react';
import type { EventItem } from '../types/api.ts';
import { ModalDialog } from './ModalDialog.tsx';

interface AddSeatsDialogProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirm: (eventId: string, seats: number) => Promise<void>;
}

export function AddSeatsDialog({ event, onClose, onConfirm }: AddSeatsDialogProps) {
  const [seatsInput, setSeatsInput] = useState('25');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSeatsInput('25');
    setErrorMsg(null);
    setSubmitting(false);
  }, [event?.id]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!event) return;

    const seats = Number(seatsInput);
    if (!Number.isInteger(seats) || seats < 1) {
      setErrorMsg('Seats to add must be a whole number of at least 1.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, seats);
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to add seats.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={event !== null}
      title={event ? `Add Seats — ${event.name}` : 'Add Seats'}
      onClose={onClose}
    >
      {event && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-slate-600">
            Current availability for <strong className="text-slate-900">{event.eventCode}</strong>:{' '}
            <strong className="text-indigo-700">{event.seatsAvailable} seats</strong>.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {[10, 25, 50, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSeatsInput(String(preset))}
                className="min-h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                +{preset} seats
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="seats-to-add" className="block text-sm font-semibold text-slate-800">
              Seats to add
            </label>
            <input
              id="seats-to-add"
              name="seats"
              type="number"
              min={1}
              step={1}
              required
              autoFocus
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-slate-900"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-11 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Updating...' : 'Confirm Add Seats'}
            </button>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
