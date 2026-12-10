import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BookingsView } from '../components/BookingsView.tsx';
import type { BookingItem } from '../types/api.ts';

const futureIso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const pastIso = () => new Date(Date.now() - 86_400_000).toISOString();

const bookingsFixture: BookingItem[] = [
  {
    id: 'bk-1',
    userId: 'usr-1',
    eventId: 'evt-1',
    tickets: 2,
    totalPrice: 159.98,
    bookedAt: new Date().toISOString(),
    status: 'confirmed',
    cancelledAt: null,
    eventCode: 'CON-01',
    eventName: 'Neon Horizons Concert',
    venue: 'Jio Garden',
    category: 'concert',
    eventDateTime: futureIso(5),
    ticketPriceAtEvent: 79.99
  },
  {
    id: 'bk-2',
    userId: 'usr-1',
    eventId: 'evt-2',
    tickets: 1,
    totalPrice: 45,
    bookedAt: new Date().toISOString(),
    status: 'cancelled',
    cancelledAt: new Date().toISOString(),
    eventCode: 'THT-02',
    eventName: 'Classic Play',
    venue: 'Prithvi Theatre',
    category: 'theatre',
    eventDateTime: futureIso(10),
    ticketPriceAtEvent: 45
  },
  {
    id: 'bk-3',
    userId: 'usr-1',
    eventId: 'evt-3',
    tickets: 3,
    totalPrice: 90,
    bookedAt: pastIso(),
    status: 'confirmed',
    cancelledAt: null,
    eventCode: 'OLD-03',
    eventName: 'Past Conference',
    venue: 'Main Hall',
    category: 'conference',
    eventDateTime: pastIso(),
    ticketPriceAtEvent: 30
  }
];

describe('BookingsView', () => {
  it('shows Cancel action only for confirmed upcoming bookings and confirms cancellation via modal', async () => {
    const user = userEvent.setup();
    const onCancelBooking = vi.fn().mockResolvedValue(undefined);

    render(<BookingsView bookings={bookingsFixture} loading={false} onCancelBooking={onCancelBooking} />);

    expect(screen.getByText('Neon Horizons Concert')).toBeInTheDocument();
    expect(screen.getByText('$159.98')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
    expect(cancelButtons[0]).toHaveAccessibleName(/cancel booking for neon horizons concert/i);

    await user.click(cancelButtons[0]);
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    expect(onCancelBooking).toHaveBeenCalledWith('bk-1');
  });
});
