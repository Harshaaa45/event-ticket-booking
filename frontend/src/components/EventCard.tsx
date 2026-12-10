import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import type { EventItem } from '../types/api.ts';
import { formatCurrency, formatEventDateTime, isEventPast } from '../utils/formatters.ts';

interface EventCardProps {
  event: EventItem;
  onSelectBook: (event: EventItem) => void;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-purple-50 text-purple-700 border-purple-200',
  conference: 'bg-sky-50 text-sky-700 border-sky-200',
  sports: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  theatre: 'bg-rose-50 text-rose-700 border-rose-200',
  festival: 'bg-amber-50 text-amber-800 border-amber-200',
  workshop: 'bg-indigo-50 text-indigo-700 border-indigo-200'
};

export function EventCard({ event, onSelectBook }: EventCardProps) {
  const started = isEventPast(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;
  const disabled = started || soldOut;

  const badgeStyle =
    CATEGORY_STYLES[event.category.toLowerCase()] ?? 'bg-slate-100 text-slate-700 border-slate-200';

  const buttonText = started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets';
  const accessibleLabel = started
    ? `Event Started: ${event.name}`
    : soldOut
      ? `Sold Out: ${event.name}`
      : `Book Tickets for ${event.name}`;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
            {event.eventCode}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-bold tracking-tight text-slate-900">{event.name}</h2>

        <dl className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <dd>{formatEventDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <dd>{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <dd>
              {soldOut ? (
                <span className="font-semibold text-red-600">0 seats remaining</span>
              ) : (
                <span>
                  <strong className="font-semibold text-slate-900">{event.seatsAvailable}</strong>{' '}
                  {event.seatsAvailable === 1 ? 'seat' : 'seats'} available
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Ticket Price</p>
          <p className="text-xl font-extrabold text-slate-900">{formatCurrency(event.ticketPrice)}</p>
        </div>

        <button
          type="button"
          disabled={disabled}
          aria-label={accessibleLabel}
          onClick={() => onSelectBook(event)}
          className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            disabled
              ? 'cursor-not-allowed bg-slate-100 text-slate-500'
              : 'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
          }`}
        >
          <Ticket className="h-4 w-4" aria-hidden="true" />
          <span>{buttonText}</span>
        </button>
      </div>
    </article>
  );
}
