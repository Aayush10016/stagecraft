import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingPassCard } from '../src/components/tickets/BookingPassCard';
import { BookingWithEvent } from '../src/types/api';

function makeBooking(overrides: Partial<BookingWithEvent> = {}): BookingWithEvent {
  return {
    id: '12345678-1111-4111-8111-111111111111',
    userId: 'usr-1',
    eventId: 'evt-1',
    tickets: 2,
    totalPrice: '176.00',
    bookedAt: '2026-12-10T10:00:00.000Z',
    status: 'CONFIRMED',
    event: {
      id: 'evt-1',
      eventCode: 'EVT-CON-204',
      name: 'Ryuichi Sakamoto Tribute Ensemble',
      venue: 'Tonhalle Zurich',
      category: 'concert',
      dateTime: '2027-05-01T19:30:00.000Z',
      ticketPrice: '88.00',
    },
    ...overrides,
  };
}

describe('BookingPassCard', () => {
  const fixedNow = new Date('2026-12-11T12:00:00.000Z');

  it('shows Cancel Booking with inline confirmation bar for active upcoming pass', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn().mockResolvedValue(undefined);
    const booking = makeBooking();

    render(
      <BookingPassCard booking={booking} onCancel={onCancel} now={fixedNow} />
    );

    expect(screen.getByText('₹176.00')).toBeInTheDocument();
    expect(screen.getByLabelText(/barcode for pass/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(screen.getByText(/release 2 seat\(s\)\?/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm cancel/i }));
    expect(onCancel).toHaveBeenCalledWith(booking.id);
  });

  it('renders CANCELLED / VOID stamp and hides cancel button for cancelled passes', () => {
    render(
      <BookingPassCard
        booking={makeBooking({ status: 'CANCELLED' })}
        onCancel={vi.fn()}
        now={fixedNow}
      />
    );

    expect(screen.getByText('CANCELLED / VOID')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /cancel booking/i })
    ).not.toBeInTheDocument();
  });
});
