import type {
  AuthResponse,
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchParams,
  User
} from '../types/api.ts';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const msg =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    const code =
      data && typeof data === 'object' && 'code' in data && typeof data.code === 'string'
        ? data.code
        : undefined;
    throw new ApiError(msg, response.status, code);
  }

  return data as T;
}

export const apiClient = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return requestJson<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return requestJson<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  getProfile(token: string): Promise<{ user: User }> {
    return requestJson<{ user: User }>('/auth/me', { method: 'GET' }, token);
  },

  listEvents(token: string, includePast = false): Promise<{ events: EventItem[] }> {
    const query = includePast ? '?includePast=true' : '';
    return requestJson<{ events: EventItem[] }>(`/events${query}`, { method: 'GET' }, token);
  },

  searchEvents(token: string, params: EventSearchParams): Promise<{ events: EventItem[] }> {
    const query = new URLSearchParams();
    if (params.name?.trim()) query.set('name', params.name.trim());
    if (params.venue?.trim()) query.set('venue', params.venue.trim());
    if (params.category?.trim()) query.set('category', params.category.trim());
    if (params.startDate?.trim()) query.set('startDate', params.startDate.trim());
    if (params.endDate?.trim()) query.set('endDate', params.endDate.trim());
    if (params.minPrice?.trim()) query.set('minPrice', params.minPrice.trim());
    if (params.maxPrice?.trim()) query.set('maxPrice', params.maxPrice.trim());
    if (params.includePast) query.set('includePast', 'true');

    const qs = query.toString();
    return requestJson<{ events: EventItem[] }>(
      `/events/search${qs ? `?${qs}` : ''}`,
      { method: 'GET' },
      token
    );
  },

  createEvent(token: string, payload: EventPayload): Promise<{ event: EventItem }> {
    return requestJson<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(
    token: string,
    id: string,
    payload: Partial<EventPayload>
  ): Promise<{ event: EventItem }> {
    return requestJson<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(token: string, id: string): Promise<{ message: string; id: string }> {
    return requestJson<{ message: string; id: string }>(
      `/events/${id}`,
      { method: 'DELETE' },
      token
    );
  },

  bookTickets(
    token: string,
    eventId: string,
    tickets: number
  ): Promise<{ booking: BookingItem; event: EventItem }> {
    return requestJson<{ booking: BookingItem; event: EventItem }>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  },

  addSeats(token: string, eventId: string, seats: number): Promise<{ event: EventItem }> {
    return requestJson<{ event: EventItem }>(
      `/events/${eventId}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  listMyBookings(token: string): Promise<{ bookings: BookingItem[] }> {
    return requestJson<{ bookings: BookingItem[] }>('/bookings/me', { method: 'GET' }, token);
  },

  cancelBooking(
    token: string,
    bookingId: string
  ): Promise<{ booking: BookingItem; event: EventItem }> {
    return requestJson<{ booking: BookingItem; event: EventItem }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  }
};
