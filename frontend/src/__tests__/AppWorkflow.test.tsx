import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.tsx';

const futureIso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

describe('App Workflow Integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('signs in as admin, navigates across Upcoming Events, My Bookings, and Admin Console, books & cancels, and signs out', async () => {
    const user = userEvent.setup();

    let seatsAvailable = 20;
    const bookingsList: Array<Record<string, unknown>> = [];

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';

      const jsonResponse = (body: unknown, status = 200) =>
        new Response(JSON.stringify(body), {
          status,
          headers: { 'Content-Type': 'application/json' }
        });

      if (url.endsWith('/api/auth/login') && method === 'POST') {
        return jsonResponse({
          token: 'fake-jwt-token',
          user: { id: 'admin-1', name: 'System Admin', email: 'admin@eventhub.local', role: 'admin' }
        });
      }

      if (url.includes('/api/events/evt-1/book') && method === 'POST') {
        seatsAvailable -= 2;
        const booking = {
          id: 'bk-99',
          userId: 'admin-1',
          eventId: 'evt-1',
          tickets: 2,
          totalPrice: 100,
          bookedAt: new Date().toISOString(),
          status: 'confirmed',
          cancelledAt: null,
          eventCode: 'CON-1',
          eventName: 'Live Jazz Night',
          venue: 'Blue Hall',
          category: 'concert',
          eventDateTime: futureIso(5),
          ticketPriceAtEvent: 50
        };
        bookingsList.unshift(booking);
        return jsonResponse(
          {
            booking,
            event: {
              id: 'evt-1',
              eventCode: 'CON-1',
              name: 'Live Jazz Night',
              venue: 'Blue Hall',
              category: 'concert',
              dateTime: futureIso(5),
              ticketPrice: 50,
              seatsAvailable,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
          },
          201
        );
      }

      if (url.includes('/api/bookings/bk-99/cancel') && method === 'POST') {
        seatsAvailable += 2;
        bookingsList[0] = { ...bookingsList[0], status: 'cancelled', cancelledAt: new Date().toISOString() };
        return jsonResponse({
          booking: bookingsList[0],
          event: {
            id: 'evt-1',
            eventCode: 'CON-1',
            name: 'Live Jazz Night',
            venue: 'Blue Hall',
            category: 'concert',
            dateTime: futureIso(5),
            ticketPrice: 50,
            seatsAvailable,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        });
      }

      if (url.includes('/api/events') && method === 'GET') {
        return jsonResponse({
          events: [
            {
              id: 'evt-1',
              eventCode: 'CON-1',
              name: 'Live Jazz Night',
              venue: 'Blue Hall',
              category: 'concert',
              dateTime: futureIso(5),
              ticketPrice: 50,
              seatsAvailable,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
          ]
        });
      }

      if (url.endsWith('/api/bookings/me') && method === 'GET') {
        return jsonResponse({ bookings: bookingsList });
      }

      return jsonResponse({ error: 'Not found' }, 404);
    });

    render(<App />);

    await user.click(screen.getByRole('button', { name: /fill demo admin/i }));
    await user.click(screen.getByRole('button', { name: /sign in to account/i }));

    expect(await screen.findByText('Live Jazz Night')).toBeInTheDocument();
    expect(document.title).toBe('Upcoming Events | EventPulse');

    // Book 2 tickets
    await user.click(screen.getByRole('button', { name: /book tickets for live jazz night/i }));
    const countInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(countInput);
    await user.type(countInput, '2');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(/booked 2 tickets for live jazz night/i);

    // Navigate to My Bookings & cancel booking
    await user.click(screen.getByRole('button', { name: /my bookings/i }));
    expect(document.title).toBe('My Bookings | EventPulse');
    expect(await screen.findByText('$100.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel booking for live jazz night/i }));
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/booking cancelled/i);

    // Navigate to Admin Console
    await user.click(screen.getByRole('button', { name: /admin console/i }));
    await waitFor(() => expect(document.title).toBe('Admin Console | EventPulse'));
    expect(screen.getByRole('button', { name: /create event/i })).toBeInTheDocument();

    // Sign out
    await user.click(screen.getByRole('button', { name: /sign out/i }));
    expect(await screen.findByRole('button', { name: /sign in to account/i })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
  });
});
