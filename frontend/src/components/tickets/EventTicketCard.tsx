import { MouseEvent } from 'react';
import { ArrowRight, Clock, MapPin } from 'lucide-react';
import { EventItem } from '../../types/api';
import { formatCurrency, formatTicketTime } from '../../utils/formatters';
import { EventPosterArt } from '../ui/EventPosterArt';
import { StatusStamp } from '../ui/StatusStamp';

interface EventTicketCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
  now?: Date;
}

export function EventTicketCard({
  event,
  onBookClick,
  now = new Date(),
}: EventTicketCardProps) {
  const eventDate = new Date(event.dateTime);
  const hasStarted = eventDate.getTime() <= now.getTime();
  const isSoldOut = event.seatsAvailable <= 0;
  const isLowStock = !isSoldOut && !hasStarted && event.seatsAvailable <= 10;
  const isUnavailable = hasStarted || isSoldOut;

  const monthLabel = new Intl.DateTimeFormat('en-IN', {
    month: 'short',
  })
    .format(eventDate)
    .toUpperCase();
  const dayLabel = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
  }).format(eventDate);

  const seatGaugePercent = isSoldOut
    ? 0
    : Math.min(100, Math.max(10, Math.round((event.seatsAvailable / 140) * 100)));

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    e.currentTarget.style.setProperty('--rx', `${(0.5 - y) * 6}deg`);
    e.currentTarget.style.setProperty('--ry', `${(x - 0.5) * 7}deg`);
    e.currentTarget.style.setProperty('--glare-x', `${Math.round(x * 100)}%`);
    e.currentTarget.style.setProperty('--glare-y', `${Math.round(y * 100)}%`);
  };

  const handleMouseLeave = (e: MouseEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty('--rx', '0deg');
    e.currentTarget.style.setProperty('--ry', '0deg');
  };

  return (
    <div className="ticket-3d-wrap">
      <article
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="ticket-3d-card group flex h-full flex-col justify-between rounded-3xl bg-white shadow-card hover:shadow-card-hover overflow-hidden border border-[#102A26]/10"
      >
        {/* Generative Poster Artwork Header */}
        <div className="relative h-36 w-full overflow-hidden">
          <EventPosterArt
            eventCode={event.eventCode}
            category={event.category}
            className="transition-transform duration-500 group-hover:scale-105"
          />

          {/* Floating Calendar Tear-Off Chip */}
          <div className="absolute top-3.5 left-3.5 flex flex-col items-center justify-center rounded-2xl bg-white/95 backdrop-blur-sm px-3 py-1.5 shadow-md">
            <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#E84A27] leading-none">
              {monthLabel}
            </span>
            <span className="font-display text-lg font-extrabold text-[#102A26] leading-tight">
              {dayLabel}
            </span>
          </div>

          <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
            <span className="rounded-full bg-white/95 backdrop-blur-sm px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#102A26] shadow-sm">
              {event.category}
            </span>
          </div>

          {isLowStock && (
            <div className="absolute bottom-3 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#E84A27] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow-md">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              ONLY {event.seatsAvailable} LEFT
            </div>
          )}
        </div>

        {/* Main Details */}
        <div className="flex flex-1 flex-col justify-between p-5 gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="tabular-ledger rounded-md bg-[#ECEAE1] px-2 py-0.5 text-[11px] font-bold text-[#102A26]">
                {event.eventCode}
              </span>
              <span className="inline-flex items-center gap-1 tabular-ledger text-[11px] text-[#5A6B67]">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.8} />
                {formatTicketTime(event.dateTime)}
              </span>
            </div>

            <h2 className="font-display text-xl font-bold leading-snug text-[#102A26] group-hover:text-[#E84A27] transition-colors">
              {event.name}
            </h2>

            <p className="inline-flex items-center gap-1.5 text-sm text-[#5A6B67]">
              <MapPin className="h-4 w-4 text-[#102A26]/65 shrink-0" strokeWidth={1.8} />
              <span className="line-clamp-1">{event.venue}</span>
            </p>

            {/* Live Seat Capacity Bar */}
            <div className="pt-1 space-y-1">
              <div className="h-1.5 w-full rounded-full bg-[#ECEAE1] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isSoldOut
                      ? 'bg-rose-600'
                      : isLowStock
                        ? 'bg-[#E84A27]'
                        : 'bg-emerald-600'
                  }`}
                  style={{ width: `${seatGaugePercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Perforated Stub Divider with Circular Side Notches */}
          <div className="relative pt-4 border-t border-dashed border-[#102A26]/15 flex items-center justify-between gap-3">
            <span
              aria-hidden="true"
              className="absolute -top-3 -left-8 h-6 w-6 rounded-full bg-[#F6F5F0]"
            />
            <span
              aria-hidden="true"
              className="absolute -top-3 -right-8 h-6 w-6 rounded-full bg-[#F6F5F0]"
            />

            <div>
              <p className="tabular-ledger text-xl font-bold text-[#102A26]">
                {formatCurrency(event.ticketPrice)}
              </p>
              <p
                className={`tabular-ledger text-[11px] font-semibold ${
                  isSoldOut
                    ? 'text-rose-700'
                    : isLowStock
                      ? 'text-[#E84A27]'
                      : 'text-[#5A6B67]'
                }`}
              >
                {event.seatsAvailable} SEATS LEFT
              </p>
            </div>

            {isUnavailable ? (
              <div className="flex flex-col items-end gap-1.5">
                <StatusStamp
                  label={hasStarted ? 'EVENT STARTED' : 'SOLD OUT'}
                  tone="crimson"
                />
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="cursor-not-allowed rounded-xl bg-[#ECEAE1] px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5A6B67]"
                >
                  {hasStarted ? 'EVENT STARTED' : 'SOLD OUT'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onBookClick(event)}
                className="group/btn inline-flex items-center gap-1.5 rounded-xl bg-[#E84A27] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#CB3B1B] active:scale-[0.98] transition-all"
              >
                BOOK TICKETS
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
              </button>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
