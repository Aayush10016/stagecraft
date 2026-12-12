-- Sample listings for reviewers. Re-running this script preserves existing inventory and bookings.
INSERT INTO events (
  id, event_code, name, venue, category, date_time,
  ticket_price, seats_available, created_at, updated_at
)
VALUES
  (gen_random_uuid(), 'DEMO-CON-001', 'Midnight Analog Live', 'Studio One, Mumbai', 'concert', CURRENT_TIMESTAMP + INTERVAL '10 days', 899.00, 72, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'DEMO-THT-002', 'The Last Monologue', 'The Black Box, Delhi', 'theatre', CURRENT_TIMESTAMP + INTERVAL '16 days', 499.00, 8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'DEMO-CNF-003', 'Build & Scale Summit', 'The Assembly, Bengaluru', 'conference', CURRENT_TIMESTAMP + INTERVAL '22 days', 1299.00, 120, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'DEMO-SPT-004', 'Friday Five-a-Side Finals', 'Five Yard Arena, Hyderabad', 'sports', CURRENT_TIMESTAMP + INTERVAL '28 days', 299.00, 48, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'DEMO-CON-005', 'Late Night Jazz Quartet', 'Blue Room, Pune', 'concert', CURRENT_TIMESTAMP + INTERVAL '34 days', 749.00, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'DEMO-THT-006', 'Stories After Dark', 'The Courtyard Stage, Jaipur', 'theatre', CURRENT_TIMESTAMP + INTERVAL '41 days', 399.00, 36, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (event_code) DO NOTHING;

DO $$
BEGIN
  IF (SELECT count(*) FROM events WHERE event_code IN (
    'DEMO-CON-001', 'DEMO-THT-002', 'DEMO-CNF-003',
    'DEMO-SPT-004', 'DEMO-CON-005', 'DEMO-THT-006'
  )) <> 6 THEN
    RAISE EXCEPTION 'Expected all six Stagecraft sample events';
  END IF;
END $$;
