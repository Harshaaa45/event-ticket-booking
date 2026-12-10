import { useState } from 'react';
import type { BookingItem } from '../types/api.ts';
import { formatCurrency, formatEventDateTime } from '../utils/formatters.ts';
import { ModalDialog } from './ModalDialog.tsx';

interface CancelBookingDialogProps {
  booking: BookingItem | null;
  onClose: () => void;
  onConfirm: (bookingId: string) => Promise<void>;
}

export function CancelBookingDialog({ booking, onClose, onConfirm }: CancelBookingDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!booking) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onConfirm(booking.id);
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to cancel booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={booking !== null}
      title="Cancel Ticket Booking?"
      onClose={() => {
        setErrorMsg(null);
        onClose();
      }}
    >
      {booking && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-slate-600">
            Are you sure you want to cancel your reservation for{' '}
            <strong className="text-slate-900">{booking.eventName}</strong>? Your{' '}
            <strong className="text-slate-900">
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
            </strong>{' '}
            ({formatCurrency(booking.totalPrice)}) will be released back to the event pool.
          </p>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">
              {booking.eventCode} · {booking.venue}
            </p>
            <p className="mt-0.5">{formatEventDateTime(booking.eventDateTime)}</p>
          </div>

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
              Keep Booking
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirm()}
              className="min-h-11 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-red-700 disabled:opacity-60"
            >
              {submitting ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
