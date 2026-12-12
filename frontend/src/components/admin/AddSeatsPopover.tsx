import { FormEvent, useState } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import { ApiClientError } from '../../api/client';
import { eventsApi } from '../../api/eventsApi';
import { EventItem } from '../../types/api';
import { useToast } from '../ui/ToastProvider';

interface AddSeatsPopoverProps {
  event: EventItem;
  onAdded: (updatedEvent: EventItem) => void;
}

export function AddSeatsPopover({ event, onAdded }: AddSeatsPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [seatsInput, setSeatsInput] = useState('25');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  const parsedSeats = Number(seatsInput);
  const isValidCount = Number.isInteger(parsedSeats) && parsedSeats >= 1;
  const previewTotal = isValidCount
    ? event.seatsAvailable + parsedSeats
    : event.seatsAvailable;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidCount) {
      setError('Enter a whole integer >= 1.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const { event: updated } = await eventsApi.addSeats(event.id, parsedSeats);
      onAdded(updated);
      showToast({
        tone: 'success',
        title: `Added ${parsedSeats} seats to ${event.eventCode}`,
        message: `Inventory updated to ${updated.seatsAvailable} seats`,
      });
      setIsOpen(false);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to add seats.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => {
          setSeatsInput('25');
          setError(null);
          setIsOpen(true);
        }}
        className="inline-flex items-center gap-1 rounded-xl border border-pine/15 bg-linen px-3 py-1.5 text-xs font-semibold text-pine hover:bg-sand whitespace-nowrap"
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
        Add Seats
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-pine/20 bg-linen p-1.5"
    >
      <input
        type="number"
        min={1}
        step={1}
        aria-label={`Seats to add to ${event.eventCode}`}
        value={seatsInput}
        onChange={(e) => {
          setSeatsInput(e.target.value);
          setError(null);
        }}
        className="tabular-ledger w-16 rounded-lg border border-pine/15 bg-surface px-2 py-1 text-xs font-bold text-pine focus:border-terracotta focus:outline-none"
      />
      <span className="tabular-ledger inline-flex items-center gap-1 text-[11px] text-muted">
        {event.seatsAvailable}
        <ArrowRight className="h-3 w-3" />
        <strong className="text-pine">{previewTotal}</strong>
      </span>
      <button
        type="submit"
        disabled={isSubmitting || !isValidCount}
        className="rounded-lg bg-forest px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-white disabled:opacity-50"
      >
        {isSubmitting ? '...' : 'Apply'}
      </button>
      <button
        type="button"
        onClick={() => setIsOpen(false)}
        aria-label="Cancel add seats"
        className="p-1 text-muted hover:text-pine"
      >
        <X className="h-3.5 w-3.5" />
      </button>
      {error && <p className="w-full text-[11px] text-crimson">{error}</p>}
    </form>
  );
}
