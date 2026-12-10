import { useEffect, useState, type FormEvent } from 'react';
import type { EventItem, EventPayload } from '../types/api.ts';
import { EVENT_CATEGORIES, toDateTimeLocalValue } from '../utils/formatters.ts';
import { ModalDialog } from './ModalDialog.tsx';

interface EventFormDialogProps {
  open: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSave: (payload: EventPayload, existingId?: string) => Promise<void>;
}

function defaultFutureDateTimeLocal(): string {
  const future = new Date(Date.now() + 7 * 86_400_000);
  future.setMinutes(0, 0, 0);
  return toDateTimeLocalValue(future.toISOString());
}

export function EventFormDialog({ open, editingEvent, onClose, onSave }: EventFormDialogProps) {
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<string>('concert');
  const [dateTimeLocal, setDateTimeLocal] = useState('');
  const [ticketPrice, setTicketPrice] = useState('49.99');
  const [seatsAvailable, setSeatsAvailable] = useState('100');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setSubmitting(false);

    if (editingEvent) {
      setEventCode(editingEvent.eventCode);
      setName(editingEvent.name);
      setVenue(editingEvent.venue);
      setCategory(editingEvent.category);
      setDateTimeLocal(toDateTimeLocalValue(editingEvent.dateTime));
      setTicketPrice(String(editingEvent.ticketPrice));
      setSeatsAvailable(String(editingEvent.seatsAvailable));
    } else {
      setEventCode('');
      setName('');
      setVenue('');
      setCategory('concert');
      setDateTimeLocal(defaultFutureDateTimeLocal());
      setTicketPrice('49.99');
      setSeatsAvailable('100');
    }
  }, [open, editingEvent]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsedDate = new Date(dateTimeLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setErrorMsg('Please select a valid event date and time.');
      return;
    }

    const numericPrice = Number(ticketPrice);
    const numericSeats = Number(seatsAvailable);

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setErrorMsg('Ticket price must be a non-negative number.');
      return;
    }
    if (!Number.isInteger(numericSeats) || numericSeats < 0) {
      setErrorMsg('Seats available must be a whole number of 0 or more.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          eventCode: eventCode.trim(),
          name: name.trim(),
          venue: venue.trim(),
          category,
          dateTime: parsedDate.toISOString(),
          ticketPrice: Math.round(numericPrice * 100) / 100,
          seatsAvailable: numericSeats
        },
        editingEvent?.id
      );
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      title={editingEvent ? `Edit Event — ${editingEvent.eventCode}` : 'Create New Event'}
      onClose={onClose}
      lightDismiss={false}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
          >
            {errorMsg}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="event-code" className="block text-sm font-semibold text-slate-800">
              Event Code <span aria-hidden="true" className="text-red-600">*</span>
            </label>
            <input
              id="event-code"
              name="eventCode"
              type="text"
              required
              autoFocus
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
              placeholder="EVT-2026-01"
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="event-category" className="block text-sm font-semibold text-slate-800">
              Category <span aria-hidden="true" className="text-red-600">*</span>
            </label>
            <select
              id="event-category"
              name="category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 capitalize text-slate-900"
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="capitalize">
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="event-name" className="block text-sm font-semibold text-slate-800">
            Event Name <span aria-hidden="true" className="text-red-600">*</span>
          </label>
          <input
            id="event-name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Symphony Under the Stars"
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="event-venue" className="block text-sm font-semibold text-slate-800">
            Venue <span aria-hidden="true" className="text-red-600">*</span>
          </label>
          <input
            id="event-venue"
            name="venue"
            type="text"
            required
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Grand Symphony Hall, Mumbai"
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="event-datetime" className="block text-sm font-semibold text-slate-800">
            Date &amp; Time <span aria-hidden="true" className="text-red-600">*</span>
          </label>
          <input
            id="event-datetime"
            name="dateTime"
            type="datetime-local"
            required
            value={dateTimeLocal}
            onChange={(e) => setDateTimeLocal(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="event-price" className="block text-sm font-semibold text-slate-800">
              Ticket Price ($) <span aria-hidden="true" className="text-red-600">*</span>
            </label>
            <input
              id="event-price"
              name="ticketPrice"
              type="number"
              min="0"
              step="0.01"
              required
              value={ticketPrice}
              onChange={(e) => setTicketPrice(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="event-seats" className="block text-sm font-semibold text-slate-800">
              Seats Available <span aria-hidden="true" className="text-red-600">*</span>
            </label>
            <input
              id="event-seats"
              name="seatsAvailable"
              type="number"
              min="0"
              step="1"
              required
              value={seatsAvailable}
              onChange={(e) => setSeatsAvailable(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-4">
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
            {submitting ? 'Saving...' : 'Save Event'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
