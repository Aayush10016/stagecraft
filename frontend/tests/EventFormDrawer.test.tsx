import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventFormDrawer } from '../src/components/admin/EventFormDrawer';
import { ToastProvider } from '../src/components/ui/ToastProvider';
import { eventsApi } from '../src/api/eventsApi';
import { ApiClientError } from '../src/api/client';

vi.mock('../src/api/eventsApi', () => ({
  eventsApi: {
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
  },
}));

describe('EventFormDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders validation feedback when required fields are missing or invalid', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <EventFormDrawer
          isOpen={true}
          editingEvent={null}
          onClose={vi.fn()}
          onSaved={vi.fn()}
        />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: /publish event/i }));

    expect(
      screen.getByText(/event code must be at least 2 characters/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/event title must be at least 2 characters/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/enter a valid non-negative price/i)
    ).toBeInTheDocument();
    expect(eventsApi.createEvent).not.toHaveBeenCalled();
  });

  it('surfaces duplicate eventCode error from backend inline on Event Code field', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.createEvent).mockRejectedValueOnce(
      new ApiClientError(
        409,
        'EVENT_CODE_EXISTS',
        'An event with code "EVT-CON-204" already exists'
      )
    );

    render(
      <ToastProvider>
        <EventFormDrawer
          isOpen={true}
          editingEvent={null}
          onClose={vi.fn()}
          onSaved={vi.fn()}
        />
      </ToastProvider>
    );

    await user.type(screen.getByLabelText(/event code/i), 'EVT-CON-204');
    await user.type(screen.getByLabelText(/event title/i), 'Duplicate Test');
    await user.type(screen.getByLabelText(/venue/i), 'Tonhalle Zurich');
    await user.type(screen.getByLabelText(/date & time/i), '2027-07-01T19:00');
    await user.type(screen.getByLabelText(/ticket price/i), '50.00');
    await user.click(screen.getByRole('button', { name: /publish event/i }));

    expect(
      await screen.findByText(/an event with code "evt-con-204" already exists/i)
    ).toBeInTheDocument();
  });
});
