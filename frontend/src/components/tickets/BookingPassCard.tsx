import { useState } from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { BookingWithEvent } from '../../types/api';
import {
  formatCurrency,
  formatTicketDate,
  formatTicketTime,
  formatTimestamp,
  generateBarcodeSegments,
} from '../../utils/formatters';
import { EventPosterArt } from '../ui/EventPosterArt';
import { StatusStamp } from '../ui/StatusStamp';

interface BookingPassCardProps {
  booking: BookingWithEvent;
  onCancel: (bookingId: string) => Promise<void>;
  now?: Date;
}

export function BookingPassCard({
  booking,
  onCancel,
  now = new Date(),
}: BookingPassCardProps) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const isCancelled = booking.status === 'CANCELLED';
  const eventHasStarted =
    new Date(booking.event.dateTime).getTime() <= now.getTime();
  const canCancel = !isCancelled && !eventHasStarted;

  const barcode = generateBarcodeSegments(booking.id, booking.event.eventCode);

  const handleConfirmCancel = async () => {
    setIsCancelling(true);
    try {
      await onCancel(booking.id);
      setConfirmingCancel(false);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <article
      className={`relative flex flex-col md:flex-row rounded-3xl overflow-hidden border transition-all ${
        isCancelled
          ? 'border-pine/10 bg-sand/70 text-muted'
          : 'border-pine/10 bg-surface text-pine shadow-card hover:shadow-card-hover'
      }`}
    >
      {/* Left Vertical Poster Spine */}
      <div
        className={`relative hidden md:block w-14 shrink-0 overflow-hidden ${
          isCancelled ? 'grayscale opacity-50' : ''
        }`}
      >
        <EventPosterArt
          eventCode={booking.event.eventCode}
          category={booking.event.category}
        />
      </div>

      {isCancelled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-8 top-6 z-10"
        >
          <StatusStamp label="CANCELLED / VOID" tone="crimson" rotated />
        </div>
      )}

      {/* Main Pass Body */}
      <div className="flex flex-1 flex-col justify-between gap-4 p-6 md:w-[66%]">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-ledger rounded-md bg-sand px-2.5 py-0.5 text-[11px] font-semibold text-pine">
              {booking.event.eventCode}
            </span>
            <span className="rounded-full border border-pine/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
              {booking.event.category}
            </span>
            <StatusStamp
              label={booking.status}
              tone={isCancelled ? 'crimson' : 'forest'}
            />
          </div>

          <h2
            className={`font-display text-xl sm:text-2xl font-bold leading-tight ${
              isCancelled ? 'line-through decoration-crimson/50' : 'text-pine'
            }`}
          >
            {booking.event.name}
          </h2>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-pine/60 shrink-0" strokeWidth={1.6} />
              {booking.event.venue}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-ledger text-xs">
              <Calendar className="h-4 w-4 text-pine/60 shrink-0" strokeWidth={1.6} />
              {formatTicketDate(booking.event.dateTime)} ·{' '}
              {formatTicketTime(booking.event.dateTime)}
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-pine/10 flex flex-wrap items-center justify-between gap-3">
          <p className="tabular-ledger text-[11px] text-muted">
            ISSUED {formatTimestamp(booking.bookedAt)} · PASS #
            {booking.id.slice(0, 8).toUpperCase()}
          </p>

          {canCancel && !confirmingCancel && (
            <button
              type="button"
              onClick={() => setConfirmingCancel(true)}
              className="rounded-xl border border-crimson/35 bg-rose-50 px-3.5 py-1.5 font-mono text-xs font-semibold text-crimson hover:bg-crimson hover:text-white transition-colors"
            >
              Cancel Booking
            </button>
          )}

          {canCancel && confirmingCancel && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-crimson/30 bg-rose-50 px-3 py-1.5">
              <span className="font-mono text-[11px] font-semibold text-crimson">
                Release {booking.tickets} seat(s)?
              </span>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => void handleConfirmCancel()}
                className="rounded-lg bg-crimson px-2.5 py-1 font-mono text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-50"
              >
                {isCancelling ? 'VOIDING...' : 'Confirm Cancel'}
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setConfirmingCancel(false)}
                className="rounded-lg bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-pine"
              >
                Keep Pass
              </button>
            </div>
          )}

          {!isCancelled && eventHasStarted && (
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Event Started — Closed
            </span>
          )}
        </div>
      </div>

      {/* Right Perforated Barcode Stub */}
      <div className="relative border-t md:border-t-0 md:border-l border-dashed border-pine/20 md:w-[30%] flex flex-col justify-between gap-4 p-6 bg-linen/55">
        <span
          aria-hidden="true"
          className="hidden md:block absolute -top-3 -left-3 h-6 w-6 rounded-full bg-linen"
        />
        <span
          aria-hidden="true"
          className="hidden md:block absolute -bottom-3 -left-3 h-6 w-6 rounded-full bg-linen"
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
              ADMITS
            </p>
            <p className="tabular-ledger text-xl font-bold text-pine">
              {booking.tickets} {booking.tickets === 1 ? 'SEAT' : 'SEATS'}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
              TOTAL PAID
            </p>
            <p className="tabular-ledger text-xl font-bold text-pine">
              {formatCurrency(booking.totalPrice)}
            </p>
          </div>
        </div>

        <div className="space-y-1.5 pt-2 border-t border-pine/10">
          <svg
            aria-label={`Barcode for pass ${booking.id}`}
            viewBox={`0 0 ${barcode.totalWidth} 36`}
            className="h-9 w-full text-pine"
            preserveAspectRatio="none"
          >
            {barcode.bars.map((bar, idx) => (
              <rect
                key={idx}
                x={bar.x}
                y={0}
                width={bar.width}
                height={36}
                fill="currentColor"
              />
            ))}
          </svg>
          <p className="tabular-ledger text-[10px] tracking-[0.2em] text-center text-muted uppercase">
            {booking.event.eventCode}-{booking.id.slice(0, 8)}
          </p>
        </div>
      </div>
    </article>
  );
}
