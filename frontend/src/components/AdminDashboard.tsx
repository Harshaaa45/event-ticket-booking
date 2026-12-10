import { Pencil, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { EventItem, EventPayload } from '../types/api.ts';
import { formatCurrency, formatEventDateTime, isEventPast } from '../utils/formatters.ts';
import { AddSeatsDialog } from './AddSeatsDialog.tsx';
import { DeleteEventDialog } from './DeleteEventDialog.tsx';
import { EventFormDialog } from './EventFormDialog.tsx';

interface AdminDashboardProps {
  events: EventItem[];
  loading: boolean;
  includePast: boolean;
  onToggleIncludePast: (includePast: boolean) => void;
  onCreateEvent: (payload: EventPayload) => Promise<void>;
  onUpdateEvent: (id: string, payload: Partial<EventPayload>) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onAddSeats: (eventId: string, seats: number) => Promise<void>;
}

export function AdminDashboard({
  events,
  loading,
  includePast,
  onToggleIncludePast,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats
}: AdminDashboardProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);

  const totalSeats = events.reduce((acc, item) => acc + item.seatsAvailable, 0);
  const soldOutCount = events.filter((item) => item.seatsAvailable === 0).length;

  const handleSave = async (payload: EventPayload, existingId?: string) => {
    if (existingId) {
      await onUpdateEvent(existingId, payload);
    } else {
      await onCreateEvent(payload);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 id="page-heading" tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create events, update pricing or schedules, replenish seat capacity, and manage inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Event</span>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Listed Events</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{events.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Available Seats
          </p>
          <p className="mt-1 text-2xl font-extrabold text-indigo-700">{totalSeats}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sold Out</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">{soldOutCount}</p>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2.5">
          <input
            id="admin-include-past"
            type="checkbox"
            checked={includePast}
            onChange={(e) => onToggleIncludePast(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
          />
          <label htmlFor="admin-include-past" className="text-sm font-medium text-slate-700">
            Include past events in management table
          </label>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <caption className="sr-only">Manage Events Inventory</caption>
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3.5">
                  Event
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Category
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Date &amp; Time
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Price
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Seats
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No events found. Create an event to get started.
                  </td>
                </tr>
              ) : (
                events.map((event) => {
                  const past = isEventPast(event.dateTime);
                  return (
                    <tr key={event.id} className="hover:bg-slate-50/75">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{event.name}</div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono">{event.eventCode}</span> · {event.venue}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 capitalize text-slate-700">{event.category}</td>
                      <td className="px-4 py-3.5 text-slate-700">
                        <div>{formatEventDateTime(event.dateTime)}</div>
                        {past && (
                          <span className="inline-block rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            Past
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {formatCurrency(event.ticketPrice)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            event.seatsAvailable === 0
                              ? 'bg-red-50 text-red-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {event.seatsAvailable}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            aria-label={`Add Seats for ${event.name}`}
                            onClick={() => setSeatsEvent(event)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Add Seats</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit ${event.name}`}
                            onClick={() => {
                              setEditingEvent(event);
                              setFormOpen(true);
                            }}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${event.name}`}
                            onClick={() => setDeletingEvent(event)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <EventFormDialog
        open={formOpen}
        editingEvent={editingEvent}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSave={handleSave}
      />

      <AddSeatsDialog
        event={seatsEvent}
        onClose={() => setSeatsEvent(null)}
        onConfirm={onAddSeats}
      />

      <DeleteEventDialog
        event={deletingEvent}
        onClose={() => setDeletingEvent(null)}
        onConfirm={onDeleteEvent}
      />
    </div>
  );
}
