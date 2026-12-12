import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '../api/client';
import { eventsApi } from '../api/eventsApi';
import { BoxOfficeFilterBar } from '../components/filters/BoxOfficeFilterBar';
import { HomeHeroBanner } from '../components/home/HomeHeroBanner';
import { Masthead } from '../components/layout/Masthead';
import { BookingDrawer } from '../components/tickets/BookingDrawer';
import { EventTicketCard } from '../components/tickets/EventTicketCard';
import { PaperSkeleton } from '../components/ui/PaperSkeleton';
import { EventItem, EventSearchParams } from '../types/api';

const INITIAL_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

function hasActiveFilters(filters: EventSearchParams): boolean {
  return Object.values(filters).some((v) => Boolean(v && v.trim() !== ''));
}

export function EventsPage() {
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async (activeFilters: EventSearchParams) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = hasActiveFilters(activeFilters)
        ? await eventsApi.searchUpcoming(activeFilters)
        : await eventsApi.listUpcoming();
      setEvents(response.events);
      if (!hasActiveFilters(activeFilters)) {
        setAllEvents(response.events);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to load upcoming events.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadEvents(filters);
    }, 220);

    return () => clearTimeout(timer);
  }, [filters, loadEvents]);

  const handleApplyPreset = (
    preset: Partial<EventSearchParams>,
    label: string
  ) => {
    if (activePreset === label) {
      setActivePreset(null);
      setFilters(INITIAL_FILTERS);
      return;
    }
    setActivePreset(label);
    setFilters({ ...INITIAL_FILTERS, ...preset });
  };

  const handleBooked = (eventId: string, ticketsBooked: number) => {
    const updateSeats = (list: EventItem[]) =>
      list.map((evt) =>
        evt.id === eventId
          ? {
              ...evt,
              seatsAvailable: Math.max(0, evt.seatsAvailable - ticketsBooked),
            }
          : evt
      );
    setEvents(updateSeats);
    setAllEvents(updateSeats);
  };

  const displayedEvents =
    activePreset === 'low_stock'
      ? events.filter((evt) => evt.seatsAvailable > 0 && evt.seatsAvailable <= 10)
      : events;

  const tickerEvents = allEvents.length > 0 ? allEvents : events;

  return (
    <div className="min-h-screen linen-canvas text-[#102A26]">
      <Masthead />

      {/* Live Now-Booking Marquee Strip */}
      {tickerEvents.length > 0 && (
        <div className="border-b border-[#102A26]/10 bg-[#102A26] text-[#F6F5F0] py-1.5 overflow-hidden">
          <div className="animate-ticker font-mono text-[11px] tracking-[0.16em] uppercase">
            {[...tickerEvents, ...tickerEvents].map((evt, idx) => (
              <span key={`${evt.id}-${idx}`} className="inline-flex items-center gap-3 px-4">
                <span className="text-[#F2A922] font-bold">{evt.eventCode}</span>
                <span>{evt.name}</span>
                <span className="text-white/60">· {evt.seatsAvailable} LEFT</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 space-y-7">
        {/* Featured Hero Spotlight + Clickable Curated Collection Banners */}
        <HomeHeroBanner
          events={tickerEvents}
          onBookFeatured={setSelectedEvent}
          onApplyPreset={handleApplyPreset}
          activePresetLabel={activePreset}
        />

        <BoxOfficeFilterBar
          filters={filters}
          onChange={(next) => {
            setActivePreset(null);
            setFilters(next);
          }}
          onReset={() => {
            setActivePreset(null);
            setFilters(INITIAL_FILTERS);
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-extrabold text-[#102A26]">
            {activePreset === 'low_stock'
              ? 'Last-Chance Seats (≤ 10 left)'
              : activePreset === 'budget'
                ? 'Shows Under ₹1,500'
                : activePreset === 'concerts'
                  ? 'Live Concerts & Sets'
                  : 'All Upcoming Shows'}
          </h2>
          <span className="tabular-ledger rounded-full border border-[#102A26]/10 bg-white px-3.5 py-1 text-xs font-semibold text-[#102A26] shadow-xs">
            {isLoading ? 'Syncing...' : `${displayedEvents.length} Show(s)`}
          </span>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-700 flex items-center justify-between gap-4"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => void loadEvents(filters)}
              className="rounded-xl bg-white px-3 py-1.5 font-mono text-xs font-semibold text-[#102A26]"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <PaperSkeleton count={6} />
        ) : displayedEvents.length === 0 ? (
          <div className="rounded-3xl border border-[#102A26]/10 bg-white p-12 text-center shadow-card space-y-3">
            <p className="font-mono text-xs uppercase tracking-widest text-[#E84A27] font-semibold">
              NO MATCHES FOUND
            </p>
            <h3 className="font-display text-2xl font-bold">
              No upcoming events matched those filters.
            </h3>
            <button
              type="button"
              onClick={() => {
                setActivePreset(null);
                setFilters(INITIAL_FILTERS);
              }}
              className="inline-block rounded-full bg-[#102A26] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#E84A27] transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedEvents.map((event) => (
              <EventTicketCard
                key={event.id}
                event={event}
                onBookClick={setSelectedEvent}
              />
            ))}
          </div>
        )}
      </main>

      <BookingDrawer
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
      />
    </div>
  );
}
