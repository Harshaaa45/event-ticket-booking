import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { BookingItem } from '../types/api.ts';
import { formatCurrency, formatEventDateTime, isEventPast } from '../utils/formatters.ts';
import { CancelBookingDialog } from './CancelBookingDialog.tsx';

interface BookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: string) => Promise<void>;
}

export function BookingsView({ bookings, loading, onCancelBooking }: BookingsViewProps) {
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="page-heading" tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review confirmed reservations, locked checkout totals, and manage cancellations.
          </p>
        </div>
        <p className="text-sm font-medium text-slate-600">
          Total reservations: <strong className="text-slate-900">{bookings.length}</strong>
        </p>
      </div>

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          {[1, 2].map((idx) => (
            <div key={idx} className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Ticket className="h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">No bookings yet</h2>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            Explore upcoming events and reserve your seats to see your tickets listed here.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = isEventPast(booking.eventDateTime);
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <li
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          booking.status === 'confirmed'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {booking.status === 'confirmed' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span className="capitalize">{booking.status}</span>
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                        {booking.eventCode}
                      </span>
                      <span className="text-xs text-slate-500">
                        Booked {formatEventDateTime(booking.bookedAt)}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900">{booking.eventName}</h2>

                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                        <span>{formatEventDateTime(booking.eventDateTime)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                        <span>{booking.venue}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 lg:border-t-0 lg:pt-0">
                    <div className="flex items-center gap-6">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Tickets
                        </p>
                        <p className="text-lg font-bold text-slate-900">{booking.tickets}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Total Paid
                        </p>
                        <p className="text-lg font-extrabold text-indigo-700">
                          {formatCurrency(booking.totalPrice)}
                        </p>
                      </div>
                    </div>

                    {canCancel ? (
                      <button
                        type="button"
                        aria-label={`Cancel Booking for ${booking.eventName}`}
                        onClick={() => setSelectedBooking(booking)}
                        className="min-h-11 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                      >
                        Cancel Booking
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-slate-500">
                        {booking.status === 'cancelled'
                          ? 'Cancelled'
                          : 'Event already started'}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CancelBookingDialog
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onConfirm={onCancelBooking}
      />
    </div>
  );
}
