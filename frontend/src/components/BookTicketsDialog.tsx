import { useEffect, useId, useState, type FormEvent } from 'react';
import type { EventItem } from '../types/api.ts';
import { formatCurrency, formatEventDateTime } from '../utils/formatters.ts';
import { ModalDialog } from './ModalDialog.tsx';

interface BookTicketsDialogProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookTicketsDialog({ event, onClose, onConfirm }: BookTicketsDialogProps) {
  const [ticketsInput, setTicketsInput] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const hintId = useId();

  useEffect(() => {
    setTicketsInput('1');
    setErrorMsg(null);
    setSubmitting(false);
  }, [event?.id]);

  const parsedTickets = Number(ticketsInput);
  const validCount =
    event !== null &&
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.seatsAvailable;
  const totalAmount = event && validCount ? event.ticketPrice * parsedTickets : 0;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!event) return;

    if (!Number.isInteger(parsedTickets) || parsedTickets < 1) {
      setErrorMsg('Ticket count must be a whole number of at least 1.');
      return;
    }
    if (parsedTickets > event.seatsAvailable) {
      setErrorMsg(`Only ${event.seatsAvailable} seats are available.`);
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, parsedTickets);
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={event !== null}
      title={event ? `Book Tickets — ${event.name}` : 'Book Tickets'}
      onClose={onClose}
    >
      {event && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-slate-900">
              {event.eventCode} · {event.venue}
            </p>
            <p className="mt-1 text-slate-600">{formatEventDateTime(event.dateTime)}</p>
            <p className="mt-2 font-medium text-indigo-700">
              {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} available ·{' '}
              {formatCurrency(event.ticketPrice)} per ticket
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label htmlFor="book-tickets-count" className="block text-sm font-semibold text-slate-800">
              Number of tickets
            </label>
            <p id={hintId} className="mt-0.5 text-xs text-slate-500">
              Enter a whole number between 1 and {event.seatsAvailable}.
            </p>
            <input
              id="book-tickets-count"
              name="tickets"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              required
              autoFocus
              aria-describedby={hintId}
              value={ticketsInput}
              onChange={(e) => setTicketsInput(e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3">
            <span className="text-sm font-medium text-slate-700">Total at Checkout</span>
            <span className="text-xl font-extrabold text-indigo-700">
              {formatCurrency(totalAmount)}
            </span>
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
              className="min-h-11 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
