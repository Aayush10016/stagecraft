import { useCallback, useEffect, useState } from 'react';
import { Calendar, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { ApiClientError } from '../api/client';
import { eventsApi } from '../api/eventsApi';
import { AddSeatsPopover } from '../components/admin/AddSeatsPopover';
import { DeleteConfirmDialog } from '../components/admin/DeleteConfirmDialog';
import { EventFormDrawer } from '../components/admin/EventFormDrawer';
import { Masthead } from '../components/layout/Masthead';
import { EventPosterArt } from '../components/ui/EventPosterArt';
import { PaperSkeleton } from '../components/ui/PaperSkeleton';
import { useToast } from '../components/ui/ToastProvider';
import { EventItem } from '../types/api';
import { formatCurrency, formatTicketDate } from '../utils/formatters';

export function AdminConsolePage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [inventoryFilter, setInventoryFilter] = useState<'ALL' | 'LOW' | 'SOLD_OUT'>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { showToast } = useToast();

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await eventsApi.listUpcoming();
      setEvents(response.events);
    } catch (err) {
      showToast({
        tone: 'error',
        title: 'Failed to fetch events',
        message: err instanceof ApiClientError ? err.message : undefined,
      });
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const totalSeatsAvailable = events.reduce(
    (sum, evt) => sum + evt.seatsAvailable,
    0
  );
  const lowStockCount = events.filter(
    (evt) => evt.seatsAvailable > 0 && evt.seatsAvailable <= 10
  ).length;
  const soldOutCount = events.filter((evt) => evt.seatsAvailable === 0).length;

  const filteredEvents = events.filter((evt) => {
    if (inventoryFilter === 'LOW') {
      return evt.seatsAvailable > 0 && evt.seatsAvailable <= 10;
    }
    if (inventoryFilter === 'SOLD_OUT') {
      return evt.seatsAvailable === 0;
    }
    return true;
  });

  const handleSaved = (savedEvent: EventItem, mode: 'create' | 'edit') => {
    setEvents((prev) => {
      const next =
        mode === 'create'
          ? [...prev, savedEvent]
          : prev.map((item) => (item.id === savedEvent.id ? savedEvent : item));
      return next.sort(
        (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
      );
    });
  };

  const handleSeatsAdded = (updatedEvent: EventItem) => {
    setEvents((prev) =>
      prev.map((item) => (item.id === updatedEvent.id ? updatedEvent : item))
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setIsDeleting(true);
    try {
      await eventsApi.deleteEvent(deletingEvent.id);
      setEvents((prev) => prev.filter((item) => item.id !== deletingEvent.id));
      showToast({
        tone: 'info',
        title: `Deleted ${deletingEvent.eventCode}`,
        message: 'Event and associated records removed.',
      });
      setDeletingEvent(null);
    } catch (err) {
      showToast({
        tone: 'error',
        title: 'Delete failed',
        message: err instanceof ApiClientError ? err.message : undefined,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen linen-canvas text-pine">
      <Masthead />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-terracotta font-semibold">
              OPERATIONS WORKBENCH
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold">
              Admin Console
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setDrawerOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-terracotta-hover transition-colors"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            Create Event
          </button>
        </div>

        {/* Sculpted Metric Strip */}
        <section
          aria-label="Box office summary metrics"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <div className="rounded-3xl border border-pine/10 bg-surface p-5 shadow-card">
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
              UPCOMING SHOWS
            </p>
            <p className="tabular-ledger text-3xl font-bold mt-1 text-pine">
              {events.length}
            </p>
          </div>
          <div className="rounded-3xl border border-pine/10 bg-surface p-5 shadow-card">
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
              AVAILABLE INVENTORY
            </p>
            <p className="tabular-ledger text-3xl font-bold mt-1 text-forest">
              {totalSeatsAvailable} seats
            </p>
          </div>
          <div className="rounded-3xl border border-pine/10 bg-surface p-5 shadow-card">
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
              ATTENTION NEEDED
            </p>
            <p className="tabular-ledger text-3xl font-bold mt-1 text-terracotta">
              {lowStockCount} low · {soldOutCount} sold out
            </p>
          </div>
        </section>

        {/* Quick Inventory Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 rounded-full border border-pine/10 bg-surface p-1 shadow-xs">
            {(
              [
                { key: 'ALL', label: `All (${events.length})` },
                { key: 'LOW', label: `Low Stock (${lowStockCount})` },
                { key: 'SOLD_OUT', label: `Sold Out (${soldOutCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setInventoryFilter(tab.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  inventoryFilter === tab.key
                    ? 'bg-pine text-white'
                    : 'text-muted hover:text-pine'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Card-Based Inventory Workbench (Replaces plain HTML table) */}
        {isLoading ? (
          <PaperSkeleton count={3} />
        ) : filteredEvents.length === 0 ? (
          <div className="rounded-3xl border border-pine/10 bg-surface p-10 text-center shadow-card space-y-2">
            <p className="font-mono text-xs uppercase tracking-widest text-terracotta font-semibold">
              NO EVENTS IN VIEW
            </p>
            <p className="text-sm text-muted">
              No events match the selected inventory filter.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredEvents.map((event) => {
              const capacityRatio = Math.min(
                100,
                Math.round((event.seatsAvailable / 150) * 100)
              );
              return (
                <div
                  key={event.id}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-pine/10 bg-surface p-4 shadow-card hover:shadow-card-hover transition-shadow"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-16 w-20 shrink-0 rounded-xl overflow-hidden">
                      <EventPosterArt
                        eventCode={event.eventCode}
                        category={event.category}
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-ledger rounded-md bg-sand px-2 py-0.5 text-[11px] font-bold text-pine whitespace-nowrap">
                          {event.eventCode}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                          {event.category}
                        </span>
                      </div>
                      <h2 className="font-display text-lg font-bold text-pine truncate">
                        {event.name}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-ledger">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatTicketDate(event.dateTime)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between lg:justify-end gap-5 pt-3 lg:pt-0 border-t lg:border-t-0 border-pine/10">
                    <div className="flex items-center gap-5">
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-widest text-muted">
                          PRICE
                        </p>
                        <p className="tabular-ledger text-sm font-bold text-pine whitespace-nowrap">
                          {formatCurrency(event.ticketPrice)}
                        </p>
                      </div>

                      <div className="w-28">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-mono text-[9px] uppercase tracking-widest text-muted">
                            SEATS
                          </span>
                          <span
                            className={`tabular-ledger font-bold ${
                              event.seatsAvailable === 0
                                ? 'text-crimson'
                                : event.seatsAvailable <= 10
                                  ? 'text-terracotta'
                                  : 'text-forest'
                            }`}
                          >
                            {event.seatsAvailable}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-sand overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              event.seatsAvailable === 0
                                ? 'bg-crimson'
                                : event.seatsAvailable <= 10
                                  ? 'bg-terracotta'
                                  : 'bg-forest'
                            }`}
                            style={{ width: `${capacityRatio}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <AddSeatsPopover
                        event={event}
                        onAdded={handleSeatsAdded}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(event);
                          setDrawerOpen(true);
                        }}
                        aria-label={`Edit ${event.eventCode}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-pine/15 bg-linen px-3 py-1.5 text-xs font-semibold text-pine hover:bg-sand whitespace-nowrap"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingEvent(event)}
                        aria-label={`Delete ${event.eventCode}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-crimson/25 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-crimson hover:bg-crimson hover:text-white transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <EventFormDrawer
        isOpen={drawerOpen}
        editingEvent={editingEvent}
        onClose={() => setDrawerOpen(false)}
        onSaved={handleSaved}
      />

      <DeleteConfirmDialog
        event={deletingEvent}
        isDeleting={isDeleting}
        onCancel={() => setDeletingEvent(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
