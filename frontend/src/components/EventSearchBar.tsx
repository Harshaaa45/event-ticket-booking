import { RotateCcw, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { EventSearchParams } from '../types/api.ts';
import { EVENT_CATEGORIES } from '../utils/formatters.ts';

interface EventSearchBarProps {
  loading: boolean;
  onSearch: (params: EventSearchParams) => Promise<void>;
  onReset: () => Promise<void>;
}

const INITIAL_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: ''
};

export function EventSearchBar({ loading, onSearch, onReset }: EventSearchBarProps) {
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onSearch(filters);
  };

  const handleClear = async () => {
    setFilters(INITIAL_FILTERS);
    await onReset();
  };

  return (
    <div role="search" aria-label="Filter upcoming events" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="search-name" className="block text-xs font-semibold text-slate-700">
              Event Name
            </label>
            <input
              id="search-name"
              name="name"
              type="search"
              value={filters.name ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Concert, Jazz, Summit..."
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div>
            <label htmlFor="search-venue" className="block text-xs font-semibold text-slate-700">
              Venue
            </label>
            <input
              id="search-venue"
              name="venue"
              type="text"
              value={filters.venue ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, venue: e.target.value }))}
              placeholder="City, Stadium, Hall..."
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div>
            <label htmlFor="search-category" className="block text-xs font-semibold text-slate-700">
              Category
            </label>
            <select
              id="search-category"
              name="category"
              value={filters.category ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm capitalize text-slate-900"
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="capitalize">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="search-min-price" className="block text-xs font-semibold text-slate-700">
                Min Price ($)
              </label>
              <input
                id="search-min-price"
                name="minPrice"
                type="number"
                min="0"
                step="0.01"
                value={filters.minPrice ?? ''}
                onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
                placeholder="0"
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="search-max-price" className="block text-xs font-semibold text-slate-700">
                Max Price ($)
              </label>
              <input
                id="search-max-price"
                name="maxPrice"
                type="number"
                min="0"
                step="0.01"
                value={filters.maxPrice ?? ''}
                onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
                placeholder="500"
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2 sm:max-w-lg">
            <div>
              <label htmlFor="search-start-date" className="block text-xs font-semibold text-slate-700">
                From Date
              </label>
              <input
                id="search-start-date"
                name="startDate"
                type="date"
                value={filters.startDate ?? ''}
                onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="search-end-date" className="block text-xs font-semibold text-slate-700">
                To Date
              </label>
              <input
                id="search-end-date"
                name="endDate"
                type="date"
                value={filters.endDate ?? ''}
                onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleClear}
              disabled={loading}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Clear Filters</span>
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search Events</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
