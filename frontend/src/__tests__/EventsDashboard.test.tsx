import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventsDashboard } from '../components/EventsDashboard.tsx';
import type { EventItem } from '../types/api.ts';

const futureIso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const pastIso = () => new Date(Date.now() - 86_400_000).toISOString();

const sampleEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CON-01',
    name: 'Indie Rock Showcase',
    venue: 'Blue Note Arena',
    category: 'concert',
    dateTime: futureIso(5),
    ticketPrice: 50,
    seatsAvailable: 12,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'evt-2',
    eventCode: 'THT-02',
    name: 'Sold Out Drama',
    venue: 'Royal Theatre',
    category: 'theatre',
    dateTime: futureIso(10),
    ticketPrice: 40,
    seatsAvailable: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'evt-3',
    eventCode: 'OLD-03',
    name: 'Started Past Event',
    venue: 'Old Venue',
    category: 'conference',
    dateTime: pastIso(),
    ticketPrice: 30,
    seatsAvailable: 20,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

describe('EventsDashboard', () => {
  it('renders events and disables booking button when sold out or already started', () => {
    render(
      <EventsDashboard
        events={sampleEvents}
        loading={false}
        onSearch={vi.fn()}
        onResetSearch={vi.fn()}
        onBookTickets={vi.fn()}
      />
    );

    const activeBookBtn = screen.getByRole('button', { name: /book tickets for indie rock showcase/i });
    expect(activeBookBtn).toBeEnabled();

    const soldOutBtn = screen.getByRole('button', { name: /sold out: sold out drama/i });
    expect(soldOutBtn).toBeDisabled();

    const pastBtn = screen.getByRole('button', { name: /event started: started past event/i });
    expect(pastBtn).toBeDisabled();
  });

  it('opens booking modal, updates total price, and submits selected ticket count', async () => {
    const user = userEvent.setup();
    const onBookTickets = vi.fn().mockResolvedValue(undefined);

    render(
      <EventsDashboard
        events={sampleEvents}
        loading={false}
        onSearch={vi.fn()}
        onResetSearch={vi.fn()}
        onBookTickets={onBookTickets}
      />
    );

    await user.click(screen.getByRole('button', { name: /book tickets for indie rock showcase/i }));

    const ticketInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(ticketInput);
    await user.type(ticketInput, '3');

    expect(screen.getByText('$150.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onBookTickets).toHaveBeenCalledWith('evt-1', 3);
  });

  it('submits search filters and resets them cleanly', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn().mockResolvedValue(undefined);
    const onResetSearch = vi.fn().mockResolvedValue(undefined);

    render(
      <EventsDashboard
        events={sampleEvents}
        loading={false}
        onSearch={onSearch}
        onResetSearch={onResetSearch}
        onBookTickets={vi.fn()}
      />
    );

    await user.type(screen.getByLabelText(/event name/i), 'Indie');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.click(screen.getByRole('button', { name: /search events/i }));

    expect(onSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Indie',
        category: 'concert'
      })
    );

    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(onResetSearch).toHaveBeenCalledTimes(1);
  });
});
