import { useEffect, useState } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import { bookingsApi } from '../../api/bookingsApi';
import { ApiClientError } from '../../api/client';
import { EventItem } from '../../types/api';
import {
  formatCurrency,
  formatTicketDate,
  formatTicketTime,
  multiplyCurrency,
} from '../../utils/formatters';
import { EventPosterArt } from '../ui/EventPosterArt';
import { useToast } from '../ui/ToastProvider';

interface BookingDrawerProps {
  event: EventItem | null;
  onClose: () => void;
  onBooked: (eventId: string, ticketsBooked: number) => void;
}

export function BookingDrawer({
  event,
  onClose,
  onBooked,
}: BookingDrawerProps) {
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    setQuantity(1);
    setErrorMessage(null);
    setIsSubmitting(false);
  }, [event?.id]);

  if (!event) {
    return null;
  }

  const maxSeats = Math.max(1, event.seatsAvailable);
  const clampQuantity = (next: number) =>
    Math.max(1, Math.min(maxSeats, Math.trunc(next)));

  const visualPassCount = Math.min(quantity, 4);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const { booking } = await bookingsApi.bookTickets(event.id, quantity);
      onBooked(event.id, quantity);
      showToast({
        tone: 'success',
        title: `Pass issued for ${event.eventCode}`,
        message: `${booking.tickets} ticket(s) confirmed · Total ${formatCurrency(
          booking.totalPrice
        )}`,
      });
      onClose();
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to complete booking. Please try again.';
      setErrorMessage(msg);
      showToast({
        tone: 'error',
        title: 'Booking failed',
        message: msg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-pine/40 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-drawer-title"
        className="animate-drawer-in flex h-full w-full max-w-md flex-col justify-between rounded-l-3xl bg-surface text-pine shadow-2xl overflow-hidden"
      >
        <div className="overflow-y-auto">
          {/* Poster Banner Header */}
          <div className="relative h-32 w-full">
            <EventPosterArt
              eventCode={event.eventCode}
              category={event.category}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking drawer"
              className="absolute top-4 right-4 rounded-full bg-surface/90 p-2 text-pine shadow-sm hover:bg-surface transition-colors"
            >
              <X className="h-4 w-4" strokeWidth={1.8} />
            </button>
            <div className="absolute bottom-3 left-6">
              <span className="rounded-full bg-surface/95 px-3 py-1 font-mono text-[11px] font-bold text-pine shadow-xs">
                {event.eventCode}
              </span>
            </div>
          </div>

          <div className="space-y-6 p-6">
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
                {event.category}
              </p>
              <h2
                id="booking-drawer-title"
                className="font-display text-2xl font-bold leading-tight"
              >
                {event.name}
              </h2>
              <p className="text-sm text-muted">{event.venue}</p>
              <p className="tabular-ledger text-xs text-muted">
                {formatTicketDate(event.dateTime)} · {formatTicketTime(event.dateTime)}
              </p>
            </div>

            {/* Dynamic Fanned Mini-Pass Preview */}
            <div className="rounded-2xl bg-linen p-4 border border-pine/10">
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
                  LIVE PASS BUNDLE
                </span>
                <span className="tabular-ledger text-xs font-bold text-pine">
                  {quantity} {quantity === 1 ? 'PASS' : 'PASSES'}
                </span>
              </div>
              <div className="flex items-center justify-center py-2">
                {Array.from({ length: visualPassCount }).map((_, idx) => (
                  <div
                    key={idx}
                    style={{
                      transform: `rotate(${(idx - (visualPassCount - 1) / 2) * 6}deg)`,
                      marginLeft: idx === 0 ? 0 : '-18px',
                    }}
                    className="flex h-16 w-24 flex-col justify-between rounded-xl border border-pine/15 bg-surface p-2 shadow-sm transition-transform duration-200"
                  >
                    <div className="flex items-center justify-between">
                      <Ticket className="h-3.5 w-3.5 text-terracotta" />
                      <span className="tabular-ledger text-[9px] font-bold text-pine">
                        #{idx + 1}
                      </span>
                    </div>
                    <p className="tabular-ledger text-[9px] text-muted truncate">
                      {event.eventCode}
                    </p>
                  </div>
                ))}
                {quantity > 4 && (
                  <span className="ml-3 rounded-full bg-pine px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                    +{quantity - 4} more
                  </span>
                )}
              </div>
            </div>

            {/* Quantity Stepper */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="ticket-quantity-input"
                  className="text-sm font-semibold text-pine"
                >
                  Ticket Quantity
                </label>
                <span className="tabular-ledger text-xs font-medium text-muted">
                  {event.seatsAvailable} available
                </span>
              </div>

              <div className="flex items-center rounded-2xl border border-pine/15 bg-linen p-1">
                <button
                  type="button"
                  aria-label="Decrease ticket quantity"
                  disabled={quantity <= 1 || isSubmitting}
                  onClick={() => setQuantity((q) => clampQuantity(q - 1))}
                  className="flex h-10 w-12 items-center justify-center rounded-xl bg-surface text-pine shadow-xs disabled:opacity-40 hover:bg-sand transition-colors"
                >
                  <Minus className="h-4 w-4" strokeWidth={1.8} />
                </button>
                <input
                  id="ticket-quantity-input"
                  type="number"
                  min={1}
                  max={maxSeats}
                  step={1}
                  value={quantity}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    if (!Number.isNaN(parsed)) {
                      setQuantity(clampQuantity(parsed));
                    }
                  }}
                  className="tabular-ledger h-10 w-full bg-transparent text-center text-lg font-bold text-pine focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase ticket quantity"
                  disabled={quantity >= maxSeats || isSubmitting}
                  onClick={() => setQuantity((q) => clampQuantity(q + 1))}
                  className="flex h-10 w-12 items-center justify-center rounded-xl bg-surface text-pine shadow-xs disabled:opacity-40 hover:bg-sand transition-colors"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.8} />
                </button>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="rounded-2xl bg-sand/70 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>Subtotal</span>
                <span className="tabular-ledger font-medium text-pine">
                  {quantity} × {formatCurrency(event.ticketPrice)}
                </span>
              </div>
              <div className="border-t border-dashed border-pine/15 pt-2 flex items-baseline justify-between">
                <span className="text-sm font-bold text-pine">Total Due</span>
                <span
                  data-testid="booking-total-price"
                  className="tabular-ledger text-2xl font-bold text-pine"
                >
                  {multiplyCurrency(event.ticketPrice, quantity)}
                </span>
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl border border-crimson/30 bg-rose-50 px-4 py-3 text-xs font-medium text-crimson"
              >
                {errorMessage}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-pine/10 bg-linen px-6 py-4 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 rounded-xl border border-pine/15 bg-surface px-4 py-3 text-xs font-semibold text-pine hover:bg-sand transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isSubmitting || event.seatsAvailable <= 0}
            className="flex-[2] rounded-xl bg-terracotta px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-terracotta-hover disabled:opacity-50 active:scale-[0.99] transition-all"
          >
            {isSubmitting ? 'CONFIRMING...' : 'CONFIRM BOOKING'}
          </button>
        </div>
      </div>
    </div>
  );
}
