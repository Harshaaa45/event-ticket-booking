import { CalendarX2 } from 'lucide-react';
import { useState } from 'react';
import type { EventItem, EventSearchParams } from '../types/api.ts';
import { BookTicketsDialog } from './BookTicketsDialog.tsx';
import { EventCard } from './EventCard.tsx';
import { EventSearchBar } from './EventSearchBar.tsx';

interface EventsDashboardProps {
  events: EventItem[];
  loading: boolean;
  onSearch: (params: EventSearchParams) => Promise<void>;
  onResetSearch: () => Promise<void>;
  onBookTickets: (eventId: string, tickets: number) => Promise<void>;
}

export function EventsDashboard({
  events,
  loading,
  onSearch,
  onResetSearch,
  onBookTickets
}: EventsDashboardProps) {
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="page-heading" tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse curated live experiences and reserve verified seats in real time.
          </p>
        </div>
        <p className="text-sm font-medium text-slate-600" aria-live="polite">
          Showing <strong className="text-slate-900">{events.length}</strong>{' '}
          {events.length === 1 ? 'event' : 'events'}
        </p>
      </div>

      <EventSearchBar loading={loading} onSearch={onSearch} onReset={onResetSearch} />

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <CalendarX2 className="h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">No matching events found</h2>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            Try clearing one or more filters or broadening your price and date range.
          </p>
          <button
            type="button"
            onClick={() => void onResetSearch()}
            className="mt-5 min-h-11 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onSelectBook={setSelectedEvent} />
          ))}
        </div>
      )}

      <BookTicketsDialog
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onConfirm={onBookTickets}
      />
    </div>
  );
}
