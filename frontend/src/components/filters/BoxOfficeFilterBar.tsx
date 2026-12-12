import { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { EventSearchParams } from '../../types/api';

const CATEGORIES = [
  { value: '', label: 'All Shows' },
  { value: 'concert', label: 'Concerts' },
  { value: 'conference', label: 'Conferences' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

interface BoxOfficeFilterBarProps {
  filters: EventSearchParams;
  onChange: (next: EventSearchParams) => void;
  onReset: () => void;
}

export function BoxOfficeFilterBar({
  filters,
  onChange,
  onReset,
}: BoxOfficeFilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activeChips: Array<{ key: keyof EventSearchParams; label: string }> = [];
  if (filters.name) activeChips.push({ key: 'name', label: `Title: ${filters.name}` });
  if (filters.venue) activeChips.push({ key: 'venue', label: `Venue: ${filters.venue}` });
  if (filters.category) {
    activeChips.push({
      key: 'category',
      label: `Category: ${filters.category}`,
    });
  }
  if (filters.startDate) {
    activeChips.push({ key: 'startDate', label: `From: ${filters.startDate}` });
  }
  if (filters.endDate) {
    activeChips.push({ key: 'endDate', label: `To: ${filters.endDate}` });
  }
  if (filters.minPrice) {
    activeChips.push({ key: 'minPrice', label: `Min: ₹${filters.minPrice}` });
  }
  if (filters.maxPrice) {
    activeChips.push({ key: 'maxPrice', label: `Max: ₹${filters.maxPrice}` });
  }

  return (
    <section
      aria-label="Event search and filters"
      className="sticky top-[68px] z-20 rounded-3xl border border-pine/10 bg-surface/95 backdrop-blur-md p-4 shadow-card space-y-3"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter by category"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CATEGORIES.map((cat) => {
            const isActive = (filters.category ?? '') === cat.value;
            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => onChange({ ...filters, category: cat.value })}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-pine text-white shadow-xs'
                    : 'bg-linen text-muted hover:bg-sand hover:text-pine'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 lg:max-w-xl">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
              strokeWidth={1.8}
            />
            <input
              type="text"
              aria-label="Search by event name"
              placeholder="Search shows or artists..."
              value={filters.name ?? ''}
              onChange={(e) => onChange({ ...filters, name: e.target.value })}
              className="w-full rounded-full border border-pine/15 bg-linen py-2 pl-10 pr-4 text-sm text-pine placeholder:text-muted focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>

          <input
            type="text"
            aria-label="Filter by venue"
            placeholder="City or venue..."
            value={filters.venue ?? ''}
            onChange={(e) => onChange({ ...filters, venue: e.target.value })}
            className="sm:w-44 rounded-full border border-pine/15 bg-linen px-4 py-2 text-sm text-pine placeholder:text-muted focus:border-terracotta focus:bg-surface focus:outline-none"
          />

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            aria-expanded={showAdvanced}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              showAdvanced
                ? 'border-pine bg-pine text-white'
                : 'border-pine/15 bg-surface text-pine hover:bg-sand'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.8} />
            Date & Price
          </button>
        </div>
      </div>

      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-t border-dashed border-pine/15 pt-3">
          <div>
            <label
              htmlFor="filter-start-date"
              className="block font-mono text-[10px] uppercase tracking-widest text-muted mb-1"
            >
              Start Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate ?? ''}
              onChange={(e) =>
                onChange({ ...filters, startDate: e.target.value })
              }
              className="tabular-ledger w-full rounded-xl border border-pine/15 bg-linen px-3 py-1.5 text-xs text-pine focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="filter-end-date"
              className="block font-mono text-[10px] uppercase tracking-widest text-muted mb-1"
            >
              End Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate ?? ''}
              onChange={(e) =>
                onChange({ ...filters, endDate: e.target.value })
              }
              className="tabular-ledger w-full rounded-xl border border-pine/15 bg-linen px-3 py-1.5 text-xs text-pine focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="filter-min-price"
              className="block font-mono text-[10px] uppercase tracking-widest text-muted mb-1"
            >
              Min Price (₹)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={filters.minPrice ?? ''}
              onChange={(e) =>
                onChange({ ...filters, minPrice: e.target.value })
              }
              className="tabular-ledger w-full rounded-xl border border-pine/15 bg-linen px-3 py-1.5 text-xs text-pine focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="block font-mono text-[10px] uppercase tracking-widest text-muted mb-1"
            >
              Max Price (₹)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="5000.00"
              value={filters.maxPrice ?? ''}
              onChange={(e) =>
                onChange({ ...filters, maxPrice: e.target.value })
              }
              className="tabular-ledger w-full rounded-xl border border-pine/15 bg-linen px-3 py-1.5 text-xs text-pine focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>
        </div>
      )}

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onChange({ ...filters, [chip.key]: '' })}
              className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1 text-xs font-medium text-pine hover:bg-pine hover:text-white transition-colors"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" strokeWidth={1.8} />
            </button>
          ))}
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:text-terracotta-hover px-2 py-1"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.8} />
            Reset Filters
          </button>
        </div>
      )}
    </section>
  );
}
