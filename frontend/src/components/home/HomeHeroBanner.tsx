import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Flame,
  MapPin,
  Music,
  Sparkles,
  Tag,
} from 'lucide-react';
import { EventItem, EventSearchParams } from '../../types/api';
import { formatCurrency, formatTicketDate } from '../../utils/formatters';
import { EventPosterArt } from '../ui/EventPosterArt';

interface HomeHeroBannerProps {
  events: EventItem[];
  onBookFeatured: (event: EventItem) => void;
  onApplyPreset: (preset: Partial<EventSearchParams>, label: string) => void;
  activePresetLabel: string | null;
}

function getCountdownParts(targetIso: string, nowMs: number) {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    days: pad(days),
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
  };
}

export function HomeHeroBanner({
  events,
  onBookFeatured,
  onApplyPreset,
  activePresetLabel,
}: HomeHeroBannerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const featuredEvent =
    events.find((evt) => evt.seatsAvailable > 0) ?? events[0] ?? null;

  const lowStockCount = events.filter(
    (evt) => evt.seatsAvailable > 0 && evt.seatsAvailable <= 10
  ).length;
  const totalSeats = events.reduce((acc, evt) => acc + evt.seatsAvailable, 0);

  const countdown = featuredEvent
    ? getCountdownParts(featuredEvent.dateTime, nowMs)
    : null;

  return (
    <section aria-label="Featured season highlights" className="space-y-5">
      {/* Main Hero Spotlight Banner */}
      <div className="relative overflow-hidden rounded-3xl hero-stage-gradient text-white shadow-card-hover p-6 sm:p-8 lg:p-10">
        {/* Decorative architectural rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full border border-amber-300/25"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Copy & Season Metrics */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-sm px-3.5 py-1.5 text-xs font-semibold tracking-wide text-amber-200">
              <span className="h-2 w-2 rounded-full bg-amber-300 animate-pulse" />
              SEASON 2026–27 · LIVE BOX OFFICE OPEN
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-[1.06] text-white">
              Front-row energy, locked the instant you tap.
            </h1>

            <p className="text-sm sm:text-base text-white/85 max-w-xl leading-relaxed">
              From symphonic synth nights at NMACC Mumbai to floodlight finals
              in Hyderabad—browse live seat inventory and claim your pass in
              seconds.
            </p>

            {/* Live Season Pulse Pills */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="rounded-2xl bg-black/20 backdrop-blur-sm px-4 py-2 border border-white/15">
                <p className="font-mono text-[10px] uppercase tracking-widest text-white/70">
                  LIVE SHOWS
                </p>
                <p className="tabular-ledger text-lg font-bold text-white">
                  {events.length} Upcoming
                </p>
              </div>
              <div className="rounded-2xl bg-black/20 backdrop-blur-sm px-4 py-2 border border-white/15">
                <p className="font-mono text-[10px] uppercase tracking-widest text-white/70">
                  OPEN INVENTORY
                </p>
                <p className="tabular-ledger text-lg font-bold text-amber-300">
                  {totalSeats} Seats
                </p>
              </div>
              <div className="rounded-2xl bg-black/20 backdrop-blur-sm px-4 py-2 border border-white/15">
                <p className="font-mono text-[10px] uppercase tracking-widest text-white/70">
                  SELLING FAST
                </p>
                <p className="tabular-ledger text-lg font-bold text-orange-200">
                  {lowStockCount} Alert(s)
                </p>
              </div>
            </div>
          </div>

          {/* Right Featured Show Spotlight Ticket */}
          {featuredEvent && (
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white text-[#102A26] shadow-2xl overflow-hidden border border-white/25 animate-float-slow">
                <div className="relative h-28">
                  <EventPosterArt
                    eventCode={featuredEvent.eventCode}
                    category={featuredEvent.category}
                  />
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#102A26] shadow-sm">
                    <Sparkles className="h-3 w-3" />
                    FEATURED NEXT SHOW
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="tabular-ledger rounded-md bg-[#ECEAE1] px-2 py-0.5 text-[11px] font-bold text-[#102A26]">
                        {featuredEvent.eventCode}
                      </span>
                      <span className="tabular-ledger text-xs font-semibold text-[#5A6B67]">
                        {formatTicketDate(featuredEvent.dateTime)}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold leading-snug">
                      {featuredEvent.name}
                    </h2>
                    <p className="inline-flex items-center gap-1 text-xs text-[#5A6B67] mt-0.5">
                      <MapPin className="h-3.5 w-3.5" />
                      {featuredEvent.venue}
                    </p>
                  </div>

                  {/* Live Countdown */}
                  {countdown && (
                    <div className="grid grid-cols-4 gap-2 rounded-2xl bg-[#F6F5F0] p-2.5 text-center">
                      {[
                        { label: 'DAYS', val: countdown.days },
                        { label: 'HRS', val: countdown.hours },
                        { label: 'MIN', val: countdown.minutes },
                        { label: 'SEC', val: countdown.seconds },
                      ].map((unit) => (
                        <div key={unit.label}>
                          <p className="tabular-ledger text-base font-bold text-[#102A26]">
                            {unit.val}
                          </p>
                          <p className="font-mono text-[9px] text-[#5A6B67]">
                            {unit.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div>
                      <p className="font-mono text-[10px] uppercase text-[#5A6B67]">
                        STARTS AT
                      </p>
                      <p className="tabular-ledger text-xl font-bold text-[#102A26]">
                        {formatCurrency(featuredEvent.ticketPrice)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={featuredEvent.seatsAvailable <= 0}
                      onClick={() => onBookFeatured(featuredEvent)}
                      className="group/btn inline-flex items-center gap-2 rounded-xl bg-[#E84A27] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#CB3B1B] disabled:opacity-50 transition-all"
                    >
                      Get Passes
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-1" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3 Clickable Curated Collection Banners */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() =>
            onApplyPreset({ category: 'concert', maxPrice: '' }, 'concerts')
          }
          className={`group flex items-center justify-between rounded-2xl p-4 text-left transition-all border ${
            activePresetLabel === 'concerts'
              ? 'bg-[#0F3D37] text-white border-[#0F3D37] shadow-card-hover'
              : 'bg-gradient-to-r from-emerald-900 to-teal-800 text-white border-transparent shadow-card hover:-translate-y-0.5'
          }`}
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-amber-300">
              <Music className="h-3.5 w-3.5" />
              SOUNDSTAGE PICKS
            </span>
            <p className="font-display text-lg font-bold">
              Live Concerts & Sets
            </p>
            <p className="text-xs text-white/80">
              Filter all upcoming music shows
            </p>
          </div>
          {/* Animated Equalizer Bars */}
          <div className="flex items-end gap-1 h-8 px-2" aria-hidden="true">
            <span className="w-1.5 h-5 rounded-full bg-amber-300 eq-bar" />
            <span className="w-1.5 h-8 rounded-full bg-amber-300 eq-bar" />
            <span className="w-1.5 h-4 rounded-full bg-amber-300 eq-bar" />
            <span className="w-1.5 h-7 rounded-full bg-amber-300 eq-bar" />
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onApplyPreset({ category: '', maxPrice: '1500' }, 'budget')
          }
          className={`group flex items-center justify-between rounded-2xl p-4 text-left transition-all border ${
            activePresetLabel === 'budget'
              ? 'ring-2 ring-[#E84A27] bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-card-hover'
              : 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border-transparent shadow-card hover:-translate-y-0.5'
          }`}
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-amber-100">
              <Tag className="h-3.5 w-3.5" />
              SMART VALUE PASSES
            </span>
            <p className="font-display text-lg font-bold">
              Shows Under ₹1,500
            </p>
            <p className="text-xs text-white/90">
              Instant filter for budget-friendly seats
            </p>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </button>

        <button
          type="button"
          onClick={() =>
            onApplyPreset({ category: '', maxPrice: '' }, 'low_stock')
          }
          className={`group flex items-center justify-between rounded-2xl p-4 text-left transition-all border ${
            activePresetLabel === 'low_stock'
              ? 'ring-2 ring-[#102A26] bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-card-hover'
              : 'bg-gradient-to-r from-rose-600 to-orange-600 text-white border-transparent shadow-card hover:-translate-y-0.5'
          }`}
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-rose-100">
              <Flame className="h-3.5 w-3.5" />
              FINAL DROPS ({lowStockCount})
            </span>
            <p className="font-display text-lg font-bold">
              Last-Chance Seats
            </p>
            <p className="text-xs text-white/90">
              Highlight shows with ≤ 10 tickets left
            </p>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </section>
  );
}
