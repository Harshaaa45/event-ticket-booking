import { useCallback, useEffect, useState } from 'react';
import { apiClient } from './api/client.ts';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthPanel } from './components/AuthPanel.tsx';
import { BookingsView } from './components/BookingsView.tsx';
import { EventsDashboard } from './components/EventsDashboard.tsx';
import { Navbar, type AppView } from './components/Navbar.tsx';
import { StatusBanner, type BannerNotice } from './components/StatusBanner.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import type { BookingItem, EventItem, EventPayload, EventSearchParams } from './types/api.ts';

function AuthenticatedWorkspace() {
  const { user, token, isRestoring, login, register, logout } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [adminEvents, setAdminEvents] = useState<EventItem[]>([]);
  const [includePastAdmin, setIncludePastAdmin] = useState(false);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [notice, setNotice] = useState<BannerNotice | null>(null);

  useEffect(() => {
    if (!user) {
      document.title = 'Sign In | EventPulse';
      return;
    }
    const titles: Record<AppView, string> = {
      events: 'Upcoming Events | EventPulse',
      bookings: 'My Bookings | EventPulse',
      admin: 'Admin Console | EventPulse'
    };
    document.title = titles[activeView];
  }, [user, activeView]);

  const fetchUpcomingEvents = useCallback(async () => {
    if (!token) return;
    setLoadingEvents(true);
    try {
      const res = await apiClient.listEvents(token, false);
      setEvents(res.events);
    } catch (error) {
      setNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to load events.'
      });
    } finally {
      setLoadingEvents(false);
    }
  }, [token]);

  const fetchAdminEvents = useCallback(
    async (includePast: boolean) => {
      if (!token || user?.role !== 'admin') return;
      setLoadingEvents(true);
      try {
        const res = await apiClient.listEvents(token, includePast);
        setAdminEvents(res.events);
      } catch (error) {
        setNotice({
          type: 'error',
          message: error instanceof Error ? error.message : 'Failed to load admin events.'
        });
      } finally {
        setLoadingEvents(false);
      }
    },
    [token, user?.role]
  );

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    setLoadingBookings(true);
    try {
      const res = await apiClient.listMyBookings(token);
      setBookings(res.bookings);
    } catch (error) {
      setNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to load bookings.'
      });
    } finally {
      setLoadingBookings(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token || !user) return;
    void fetchUpcomingEvents();
    void fetchBookings();
    if (user.role === 'admin') {
      void fetchAdminEvents(includePastAdmin);
    }
  }, [token, user, includePastAdmin, fetchUpcomingEvents, fetchBookings, fetchAdminEvents]);

  const handleSearchEvents = async (params: EventSearchParams) => {
    if (!token) return;
    setLoadingEvents(true);
    setNotice(null);
    try {
      const res = await apiClient.searchEvents(token, params);
      setEvents(res.events);
    } catch (error) {
      setNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to search events.'
      });
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleBookTickets = async (eventId: string, tickets: number) => {
    if (!token) return;
    const res = await apiClient.bookTickets(token, eventId, tickets);
    setNotice({
      type: 'success',
      message: `Booked ${res.booking.tickets} ${
        res.booking.tickets === 1 ? 'ticket' : 'tickets'
      } for ${res.event.name}!`
    });
    await Promise.all([
      fetchUpcomingEvents(),
      fetchBookings(),
      user?.role === 'admin' ? fetchAdminEvents(includePastAdmin) : Promise.resolve()
    ]);
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!token) return;
    const res = await apiClient.cancelBooking(token, bookingId);
    setNotice({
      type: 'success',
      message: `Booking cancelled. ${res.booking.tickets} ${
        res.booking.tickets === 1 ? 'seat' : 'seats'
      } returned to ${res.event.name}.`
    });
    await Promise.all([
      fetchUpcomingEvents(),
      fetchBookings(),
      user?.role === 'admin' ? fetchAdminEvents(includePastAdmin) : Promise.resolve()
    ]);
  };

  const handleCreateEvent = async (payload: EventPayload) => {
    if (!token) return;
    const res = await apiClient.createEvent(token, payload);
    setNotice({
      type: 'success',
      message: `Created event "${res.event.name}" (${res.event.eventCode}).`
    });
    await Promise.all([fetchUpcomingEvents(), fetchAdminEvents(includePastAdmin)]);
  };

  const handleUpdateEvent = async (id: string, payload: Partial<EventPayload>) => {
    if (!token) return;
    const res = await apiClient.updateEvent(token, id, payload);
    setNotice({
      type: 'success',
      message: `Updated event "${res.event.name}".`
    });
    await Promise.all([fetchUpcomingEvents(), fetchAdminEvents(includePastAdmin), fetchBookings()]);
  };

  const handleDeleteEvent = async (id: string) => {
    if (!token) return;
    await apiClient.deleteEvent(token, id);
    setNotice({
      type: 'success',
      message: 'Event deleted successfully.'
    });
    await Promise.all([fetchUpcomingEvents(), fetchAdminEvents(includePastAdmin), fetchBookings()]);
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    if (!token) return;
    const res = await apiClient.addSeats(token, eventId, seats);
    setNotice({
      type: 'success',
      message: `Added ${seats} seats to "${res.event.name}" (${res.event.seatsAvailable} available).`
    });
    await Promise.all([fetchUpcomingEvents(), fetchAdminEvents(includePastAdmin)]);
  };

  const handleLogout = () => {
    logout();
    setActiveView('events');
    setNotice(null);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <Navbar user={user} activeView={activeView} onNavigate={setActiveView} onLogout={handleLogout} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {isRestoring ? (
          <div className="flex items-center justify-center py-24">
            <p className="text-sm font-semibold text-slate-600">Restoring your session...</p>
          </div>
        ) : !user ? (
          <AuthPanel onLogin={login} onRegister={register} />
        ) : (
          <>
            <StatusBanner notice={notice} onDismiss={() => setNotice(null)} />

            {activeView === 'events' && (
              <EventsDashboard
                events={events}
                loading={loadingEvents}
                onSearch={handleSearchEvents}
                onResetSearch={fetchUpcomingEvents}
                onBookTickets={handleBookTickets}
              />
            )}

            {activeView === 'bookings' && (
              <BookingsView
                bookings={bookings}
                loading={loadingBookings}
                onCancelBooking={handleCancelBooking}
              />
            )}

            {activeView === 'admin' && user.role === 'admin' && (
              <AdminDashboard
                events={adminEvents}
                loading={loadingEvents}
                includePast={includePastAdmin}
                onToggleIncludePast={setIncludePastAdmin}
                onCreateEvent={handleCreateEvent}
                onUpdateEvent={handleUpdateEvent}
                onDeleteEvent={handleDeleteEvent}
                onAddSeats={handleAddSeats}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        EventPulse · Built with strict Red-Green-Refactor TDD, SQLite persistence, React &amp; Tailwind CSS
      </footer>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AuthenticatedWorkspace />
    </AuthProvider>
  );
}

export default App;
