import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminDashboard } from '../components/AdminDashboard.tsx';
import type { EventItem } from '../types/api.ts';

const futureIso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

const sampleEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CONF-101',
    name: 'Cloud Summit',
    venue: 'Convention Center',
    category: 'conference',
    dateTime: futureIso(8),
    ticketPrice: 120,
    seatsAvailable: 45,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

describe('AdminDashboard', () => {
  it('creates a new event through the EventFormDialog', async () => {
    const user = userEvent.setup();
    const onCreateEvent = vi.fn().mockResolvedValue(undefined);

    render(
      <AdminDashboard
        events={sampleEvents}
        loading={false}
        includePast={false}
        onToggleIncludePast={vi.fn()}
        onCreateEvent={onCreateEvent}
        onUpdateEvent={vi.fn()}
        onDeleteEvent={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /create event/i }));
    await user.type(screen.getByLabelText(/event code/i), 'JAZZ-99');
    await user.type(screen.getByLabelText(/event name/i), 'Jazz Evening');
    await user.type(screen.getByLabelText(/venue/i), 'Blue Hall');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    const dateInput = screen.getByLabelText(/date & time/i);
    await user.clear(dateInput);
    await user.type(dateInput, '2027-06-15T19:30');
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '65');
    await user.clear(screen.getByLabelText(/seats available/i));
    await user.type(screen.getByLabelText(/seats available/i), '100');

    await user.click(screen.getByRole('button', { name: /save event/i }));

    expect(onCreateEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventCode: 'JAZZ-99',
        name: 'Jazz Evening',
        venue: 'Blue Hall',
        category: 'concert',
        ticketPrice: 65,
        seatsAvailable: 100
      })
    );
  });

  it('adds seats, updates an event, and deletes an event via dialogs', async () => {
    const user = userEvent.setup();
    const onAddSeats = vi.fn().mockResolvedValue(undefined);
    const onUpdateEvent = vi.fn().mockResolvedValue(undefined);
    const onDeleteEvent = vi.fn().mockResolvedValue(undefined);

    render(
      <AdminDashboard
        events={sampleEvents}
        loading={false}
        includePast={false}
        onToggleIncludePast={vi.fn()}
        onCreateEvent={vi.fn()}
        onUpdateEvent={onUpdateEvent}
        onDeleteEvent={onDeleteEvent}
        onAddSeats={onAddSeats}
      />
    );

    await user.click(screen.getByRole('button', { name: /add seats for cloud summit/i }));
    const seatsInput = screen.getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '50');
    await user.click(screen.getByRole('button', { name: /confirm add seats/i }));
    expect(onAddSeats).toHaveBeenCalledWith('evt-1', 50);

    await user.click(screen.getByRole('button', { name: /edit cloud summit/i }));
    const nameInput = screen.getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Cloud Summit Pro');
    await user.click(screen.getByRole('button', { name: /save event/i }));
    expect(onUpdateEvent).toHaveBeenCalledWith(
      'evt-1',
      expect.objectContaining({ name: 'Cloud Summit Pro' })
    );

    await user.click(screen.getByRole('button', { name: /delete cloud summit/i }));
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));
    expect(onDeleteEvent).toHaveBeenCalledWith('evt-1');
  });
});
