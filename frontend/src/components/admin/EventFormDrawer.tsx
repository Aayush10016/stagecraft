import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ApiClientError } from '../../api/client';
import { EventMutationPayload, eventsApi } from '../../api/eventsApi';
import { EventItem } from '../../types/api';
import { useToast } from '../ui/ToastProvider';

const CATEGORY_OPTIONS = ['concert', 'conference', 'sports', 'theatre'];

interface EventFormDrawerProps {
  isOpen: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem, mode: 'create' | 'edit') => void;
}

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function EventFormDrawer({
  isOpen,
  editingEvent,
  onClose,
  onSaved,
}: EventFormDrawerProps) {
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('concert');
  const [dateTimeLocal, setDateTimeLocal] = useState('');
  const [ticketPrice, setTicketPrice] = useState('');
  const [seatsAvailable, setSeatsAvailable] = useState('50');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!isOpen) return;
    if (editingEvent) {
      setEventCode(editingEvent.eventCode);
      setName(editingEvent.name);
      setVenue(editingEvent.venue);
      setCategory(editingEvent.category);
      setDateTimeLocal(toDatetimeLocalValue(editingEvent.dateTime));
      setTicketPrice(editingEvent.ticketPrice);
      setSeatsAvailable(String(editingEvent.seatsAvailable));
    } else {
      setEventCode('');
      setName('');
      setVenue('');
      setCategory('concert');
      setDateTimeLocal('');
      setTicketPrice('');
      setSeatsAvailable('50');
    }
    setFieldErrors({});
    setFormError(null);
    setIsSubmitting(false);
  }, [isOpen, editingEvent]);

  if (!isOpen) return null;

  const validateClient = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (eventCode.trim().length < 2) {
      errors.eventCode = 'Event code must be at least 2 characters.';
    }
    if (name.trim().length < 2) {
      errors.name = 'Event title must be at least 2 characters.';
    }
    if (venue.trim().length < 2) {
      errors.venue = 'Venue must be at least 2 characters.';
    }
    if (!category.trim()) {
      errors.category = 'Category is required.';
    }
    if (!dateTimeLocal || Number.isNaN(Date.parse(dateTimeLocal))) {
      errors.dateTime = 'Provide a valid event date and time.';
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(ticketPrice.trim())) {
      errors.ticketPrice = 'Enter a valid non-negative price (max 2 decimals).';
    }
    const parsedSeats = Number(seatsAvailable);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
      errors.seatsAvailable = 'Seats must be a whole integer >= 0.';
    }
    return errors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSubmitting(true);

    const payload: EventMutationPayload = {
      eventCode: eventCode.trim().toUpperCase(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim().toLowerCase(),
      dateTime: new Date(dateTimeLocal).toISOString(),
      ticketPrice: ticketPrice.trim(),
      seatsAvailable: Number(seatsAvailable),
    };

    try {
      if (editingEvent) {
        const { event } = await eventsApi.updateEvent(editingEvent.id, payload);
        showToast({
          tone: 'success',
          title: `Updated ${event.eventCode}`,
          message: event.name,
        });
        onSaved(event, 'edit');
      } else {
        const { event } = await eventsApi.createEvent(payload);
        showToast({
          tone: 'success',
          title: `Created ${event.eventCode}`,
          message: event.name,
        });
        onSaved(event, 'create');
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'EVENT_CODE_EXISTS') {
          setFieldErrors({ eventCode: err.message });
        } else if (err.details.length > 0) {
          const mapped: Record<string, string> = {};
          for (const d of err.details) {
            if (d.field) mapped[d.field] = d.message;
          }
          setFieldErrors(mapped);
          setFormError(err.message);
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Failed to save event. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-pine/40 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-drawer-title"
        className="animate-drawer-in flex h-full w-full max-w-lg flex-col rounded-l-3xl bg-surface text-pine shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-pine/10 bg-linen px-6 py-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-terracotta font-semibold">
              {editingEvent ? 'EDIT SHOW' : 'PUBLISH NEW SHOW'}
            </p>
            <h2 id="event-form-drawer-title" className="font-display text-xl font-bold">
              {editingEvent ? `Update ${editingEvent.eventCode}` : 'Create Event'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event form"
            className="rounded-full border border-pine/15 bg-surface p-2 hover:bg-sand"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="flex flex-1 flex-col justify-between overflow-y-auto"
        >
          <div className="space-y-4 p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="event-code-input"
                  className="block text-xs font-semibold text-pine mb-1.5"
                >
                  Event Code
                </label>
                <input
                  id="event-code-input"
                  type="text"
                  placeholder="STG-CON-205"
                  value={eventCode}
                  onChange={(e) => setEventCode(e.target.value)}
                  className="tabular-ledger w-full rounded-xl border border-pine/15 bg-linen px-3.5 py-2.5 text-sm uppercase focus:border-terracotta focus:bg-surface focus:outline-none"
                />
                {fieldErrors.eventCode && (
                  <p role="alert" className="mt-1 text-xs text-crimson">
                    {fieldErrors.eventCode}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="event-category-input"
                  className="block text-xs font-semibold text-pine mb-1.5"
                >
                  Category
                </label>
                <select
                  id="event-category-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-pine/15 bg-linen px-3.5 py-2.5 text-sm capitalize focus:border-terracotta focus:bg-surface focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                {fieldErrors.category && (
                  <p role="alert" className="mt-1 text-xs text-crimson">
                    {fieldErrors.category}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="event-name-input"
                className="block text-xs font-semibold text-pine mb-1.5"
              >
                Event Title
              </label>
              <input
                id="event-name-input"
                type="text"
                placeholder="Midnight Symphony Live"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-pine/15 bg-linen px-3.5 py-2.5 text-sm focus:border-terracotta focus:bg-surface focus:outline-none"
              />
              {fieldErrors.name && (
                <p role="alert" className="mt-1 text-xs text-crimson">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="event-venue-input"
                className="block text-xs font-semibold text-pine mb-1.5"
              >
                Venue
              </label>
              <input
                id="event-venue-input"
                type="text"
                placeholder="NMACC Grand Theatre, Mumbai"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full rounded-xl border border-pine/15 bg-linen px-3.5 py-2.5 text-sm focus:border-terracotta focus:bg-surface focus:outline-none"
              />
              {fieldErrors.venue && (
                <p role="alert" className="mt-1 text-xs text-crimson">
                  {fieldErrors.venue}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="event-datetime-input"
                className="block text-xs font-semibold text-pine mb-1.5"
              >
                Date & Time
              </label>
              <input
                id="event-datetime-input"
                type="datetime-local"
                value={dateTimeLocal}
                onChange={(e) => setDateTimeLocal(e.target.value)}
                className="tabular-ledger w-full rounded-xl border border-pine/15 bg-linen px-3.5 py-2.5 text-sm focus:border-terracotta focus:bg-surface focus:outline-none"
              />
              {fieldErrors.dateTime && (
                <p role="alert" className="mt-1 text-xs text-crimson">
                  {fieldErrors.dateTime}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="event-price-input"
                  className="block text-xs font-semibold text-pine mb-1.5"
                >
                  Ticket Price (₹)
                </label>
                <input
                  id="event-price-input"
                  type="text"
                  inputMode="decimal"
                  placeholder="999.00"
                  value={ticketPrice}
                  onChange={(e) => setTicketPrice(e.target.value)}
                  className="tabular-ledger w-full rounded-xl border border-pine/15 bg-linen px-3.5 py-2.5 text-sm focus:border-terracotta focus:bg-surface focus:outline-none"
                />
                {fieldErrors.ticketPrice && (
                  <p role="alert" className="mt-1 text-xs text-crimson">
                    {fieldErrors.ticketPrice}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="event-seats-input"
                  className="block text-xs font-semibold text-pine mb-1.5"
                >
                  Seats Available
                </label>
                <input
                  id="event-seats-input"
                  type="number"
                  min={0}
                  step={1}
                  value={seatsAvailable}
                  onChange={(e) => setSeatsAvailable(e.target.value)}
                  className="tabular-ledger w-full rounded-xl border border-pine/15 bg-linen px-3.5 py-2.5 text-sm focus:border-terracotta focus:bg-surface focus:outline-none"
                />
                {fieldErrors.seatsAvailable && (
                  <p role="alert" className="mt-1 text-xs text-crimson">
                    {fieldErrors.seatsAvailable}
                  </p>
                )}
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-2xl border border-crimson/30 bg-rose-50 px-4 py-2.5 text-xs font-medium text-crimson"
              >
                {formError}
              </div>
            )}
          </div>

          <div className="border-t border-pine/10 bg-linen px-6 py-4 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 rounded-xl border border-pine/15 bg-surface px-4 py-3 text-xs font-semibold text-pine hover:bg-sand"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-[2] rounded-xl bg-terracotta px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-terracotta-hover disabled:opacity-50"
            >
              {isSubmitting
                ? 'SAVING...'
                : editingEvent
                  ? 'SAVE CHANGES'
                  : 'PUBLISH EVENT'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
