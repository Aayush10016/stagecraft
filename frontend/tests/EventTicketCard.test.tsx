import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventTicketCard } from '../src/components/tickets/EventTicketCard';
import { EventItem } from '../src/types/api';

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 'evt-1',
    eventCode: 'EVT-CON-204',
    name: 'Ryuichi Sakamoto Tribute Ensemble',
    venue: 'Tonhalle Zurich',
    category: 'concert',
    dateTime: '2027-06-15T19:30:00.000Z',
    ticketPrice: '88.00',
    seatsAvailable: 42,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('EventTicketCard', () => {
  const fixedNow = new Date('2026-12-11T12:00:00.000Z');

  it('renders available event with low-stock badge when <= 10 seats and triggers onBookClick', async () => {
    const user = userEvent.setup();
    const onBookClick = vi.fn();
    const event = makeEvent({ seatsAvailable: 7 });

    render(
      <EventTicketCard event={event} onBookClick={onBookClick} now={fixedNow} />
    );

    expect(screen.getByText('EVT-CON-204')).toBeInTheDocument();
    expect(screen.getByText('ONLY 7 LEFT')).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: /book tickets/i });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);
    expect(onBookClick).toHaveBeenCalledWith(event);
  });

  it('disables booking and shows SOLD OUT stamp when seatsAvailable is 0', () => {
    render(
      <EventTicketCard
        event={makeEvent({ seatsAvailable: 0 })}
        onBookClick={vi.fn()}
        now={fixedNow}
      />
    );

    const disabledButton = screen.getByRole('button', { name: /sold out/i });
    expect(disabledButton).toBeDisabled();
    expect(screen.getAllByText('SOLD OUT').length).toBeGreaterThanOrEqual(1);
  });

  it('disables booking and shows EVENT STARTED stamp when dateTime is in the past', () => {
    render(
      <EventTicketCard
        event={makeEvent({
          dateTime: '2026-12-01T19:30:00.000Z',
          seatsAvailable: 25,
        })}
        onBookClick={vi.fn()}
        now={fixedNow}
      />
    );

    const disabledButton = screen.getByRole('button', { name: /event started/i });
    expect(disabledButton).toBeDisabled();
    expect(screen.getAllByText('EVENT STARTED').length).toBeGreaterThanOrEqual(1);
  });
});
