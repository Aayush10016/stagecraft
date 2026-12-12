import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingDrawer } from '../src/components/tickets/BookingDrawer';
import { ToastProvider } from '../src/components/ui/ToastProvider';
import { bookingsApi } from '../src/api/bookingsApi';
import { EventItem } from '../src/types/api';

vi.mock('../src/api/bookingsApi', () => ({
  bookingsApi: {
    bookTickets: vi.fn(),
  },
}));

const sampleEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'EVT-THT-118',
  name: 'Brecht: Mother Courage',
  venue: 'Schauspielhaus Pfauen',
  category: 'theatre',
  dateTime: '2027-04-20T19:00:00.000Z',
  ticketPrice: '19.99',
  seatsAvailable: 3,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('BookingDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('clamps quantity stepper to [1, seatsAvailable] and updates live total price accurately', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <BookingDrawer event={sampleEvent} onClose={vi.fn()} onBooked={vi.fn()} />
      </ToastProvider>
    );

    const decrement = screen.getByRole('button', { name: /decrease ticket quantity/i });
    const increment = screen.getByRole('button', { name: /increase ticket quantity/i });
    const input = screen.getByRole('spinbutton', {
      name: /ticket quantity/i,
    }) as HTMLInputElement;

    expect(input.value).toBe('1');
    expect(decrement).toBeDisabled();
    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('₹19.99');

    await user.click(increment);
    expect(input.value).toBe('2');
    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('₹39.98');

    await user.click(increment);
    expect(input.value).toBe('3');
    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('₹59.97');
    expect(increment).toBeDisabled();
  });

  it('submits booking and notifies onBooked and onClose', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onBooked = vi.fn();
    vi.mocked(bookingsApi.bookTickets).mockResolvedValueOnce({
      booking: {
        id: 'bkg-1',
        userId: 'usr-1',
        eventId: 'evt-1',
        tickets: 2,
        totalPrice: '39.98',
        bookedAt: '2026-12-11T12:00:00.000Z',
        status: 'CONFIRMED',
      },
    });

    render(
      <ToastProvider>
        <BookingDrawer event={sampleEvent} onClose={onClose} onBooked={onBooked} />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: /increase ticket quantity/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(bookingsApi.bookTickets).toHaveBeenCalledWith('evt-1', 2);
    expect(onBooked).toHaveBeenCalledWith('evt-1', 2);
    expect(onClose).toHaveBeenCalled();
  });
});
