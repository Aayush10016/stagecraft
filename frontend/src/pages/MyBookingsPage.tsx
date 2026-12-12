import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/bookingsApi';
import { ApiClientError } from '../api/client';
import { Masthead } from '../components/layout/Masthead';
import { BookingPassCard } from '../components/tickets/BookingPassCard';
import { PaperSkeleton } from '../components/ui/PaperSkeleton';
import { useToast } from '../components/ui/ToastProvider';
import { BookingWithEvent } from '../types/api';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'CONFIRMED' | 'CANCELLED'>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { showToast } = useToast();

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await bookingsApi.listMyBookings();
      setBookings(response.bookings);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to load your bookings.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancelBooking = async (bookingId: string) => {
    try {
      const { booking: updated } = await bookingsApi.cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: updated.status } : item
        )
      );
      showToast({
        tone: 'info',
        title: 'Booking cancelled',
        message: 'Seats have been returned to live availability.',
      });
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to cancel this booking.';
      showToast({
        tone: 'error',
        title: 'Cancellation failed',
        message: msg,
      });
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const visibleBookings = bookings.filter((b) =>
    filterStatus === 'ALL' ? true : b.status === filterStatus
  );

  return (
    <div className="min-h-screen linen-canvas text-pine">
      <Masthead />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-terracotta font-semibold">
              PASS WALLET
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold">
              My Passes
            </h1>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-pine/10 bg-surface p-1 shadow-xs">
            {(['ALL', 'CONFIRMED', 'CANCELLED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterStatus(tab)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  filterStatus === tab
                    ? 'bg-pine text-white'
                    : 'text-muted hover:text-pine'
                }`}
              >
                {tab === 'ALL'
                  ? `All (${bookings.length})`
                  : tab === 'CONFIRMED'
                    ? `Active (${confirmedCount})`
                    : `Cancelled (${bookings.length - confirmedCount})`}
              </button>
            ))}
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl border border-crimson/30 bg-rose-50 p-4 text-sm text-crimson"
          >
            {errorMessage}
          </div>
        )}

        {isLoading ? (
          <PaperSkeleton count={3} />
        ) : visibleBookings.length === 0 ? (
          <div className="rounded-3xl border border-pine/10 bg-surface p-12 text-center shadow-card space-y-4">
            <p className="font-mono text-xs uppercase tracking-widest text-terracotta font-semibold">
              NO PASSES HERE
            </p>
            <h2 className="font-display text-2xl font-bold">
              {bookings.length === 0
                ? 'Your pass wallet is empty.'
                : 'No passes match this status filter.'}
            </h2>
            {bookings.length === 0 && (
              <Link
                to="/"
                className="inline-block rounded-full bg-terracotta px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-terracotta-hover"
              >
                Discover Events
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {visibleBookings.map((booking) => (
              <BookingPassCard
                key={booking.id}
                booking={booking}
                onCancel={handleCancelBooking}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
