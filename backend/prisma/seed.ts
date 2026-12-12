import bcrypt from 'bcryptjs';
import { Prisma, PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function seed(): Promise<void> {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const patronPassword = process.env.SEED_PATRON_PASSWORD;
  if (!adminPassword || !patronPassword || adminPassword.length < 12 || patronPassword.length < 12 || adminPassword === patronPassword) {
    throw new Error('Set distinct local seed passwords with at least 12 characters each.');
  }

  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
  const patronPasswordHash = await bcrypt.hash(patronPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@stagecraft.in' },
    update: {
      name: 'Rohan Deshmukh',
      role: 'ADMIN',
      passwordHash: adminPasswordHash,
    },
    create: {
      name: 'Rohan Deshmukh',
      email: 'admin@stagecraft.in',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const patron = await prisma.user.upsert({
    where: { email: 'patron@stagecraft.in' },
    update: {
      name: 'Ananya Verma',
      role: 'USER',
      passwordHash: patronPasswordHash,
    },
    create: {
      name: 'Ananya Verma',
      email: 'patron@stagecraft.in',
      passwordHash: patronPasswordHash,
      role: 'USER',
    },
  });

  // Clean up old demo records if re-seeding after theme update
  await prisma.event.deleteMany({
    where: {
      eventCode: {
        in: [
          'EVT-CON-204',
          'EVT-THT-118',
          'EVT-CNF-309',
          'EVT-SPT-412',
          'EVT-CON-515',
          'EVT-CNF-602',
          'EVT-CON-001',
          'EVT-SPT-004',
        ],
      },
    },
  });

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const eventsData = [
    {
      eventCode: 'STG-CON-101',
      name: 'Midnight Analog & Orchestra Live',
      venue: 'NMACC Grand Theatre, Mumbai',
      category: 'concert',
      dateTime: new Date(now + 6 * dayMs),
      ticketPrice: new Prisma.Decimal('1499.00'),
      seatsAvailable: 42,
    },
    {
      eventCode: 'STG-THT-204',
      name: 'Tughlaq — Contemporary Stage Revival',
      venue: 'Prithvi Theatre, Juhu, Mumbai',
      category: 'theatre',
      dateTime: new Date(now + 11 * dayMs),
      ticketPrice: new Prisma.Decimal('699.00'),
      seatsAvailable: 6,
    },
    {
      eventCode: 'STG-CNF-312',
      name: 'Systems & Scale Engineering Summit',
      venue: 'KTPO Convention Centre, Bengaluru',
      category: 'conference',
      dateTime: new Date(now + 18 * dayMs),
      ticketPrice: new Prisma.Decimal('3499.00'),
      seatsAvailable: 140,
    },
    {
      eventCode: 'STG-SPT-408',
      name: 'Pro Kabaddi & Track Floodlight Finals',
      venue: 'Gachibowli Indoor Stadium, Hyderabad',
      category: 'sports',
      dateTime: new Date(now + 24 * dayMs),
      ticketPrice: new Prisma.Decimal('1250.00'),
      seatsAvailable: 0,
    },
    {
      eventCode: 'STG-CON-519',
      name: 'Nils Frahm & Modular Quartet',
      venue: 'Jawaharlal Nehru Auditorium, Pune',
      category: 'concert',
      dateTime: new Date(now + 31 * dayMs),
      ticketPrice: new Prisma.Decimal('1899.00'),
      seatsAvailable: 68,
    },
    {
      eventCode: 'STG-CNF-625',
      name: 'Applied AI & Distributed Ledger Forum',
      venue: 'Bharat Mandapam, New Delhi',
      category: 'conference',
      dateTime: new Date(now + 42 * dayMs),
      ticketPrice: new Prisma.Decimal('2750.00'),
      seatsAvailable: 9,
    },
    {
      eventCode: 'STG-CON-001',
      name: 'Archive Session: Acoustic Echoes',
      venue: 'Kalaghoda Courtyard, Mumbai',
      category: 'concert',
      dateTime: new Date(now - 9 * dayMs),
      ticketPrice: new Prisma.Decimal('799.00'),
      seatsAvailable: 15,
    },
    {
      eventCode: 'STG-SPT-003',
      name: 'Coastal Twilight Cycling Criterium',
      venue: 'Miramar Promenade, Goa',
      category: 'sports',
      dateTime: new Date(now - 3 * dayMs),
      ticketPrice: new Prisma.Decimal('599.00'),
      seatsAvailable: 30,
    },
  ];

  for (const event of eventsData) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.dateTime,
        ticketPrice: event.ticketPrice,
        seatsAvailable: event.seatsAvailable,
      },
      create: event,
    });
  }

  const existingBookingsCount = await prisma.booking.count({
    where: { userId: patron.id },
  });

  if (existingBookingsCount === 0) {
    const firstEvent = await prisma.event.findUnique({
      where: { eventCode: 'STG-CON-101' },
    });
    if (firstEvent && firstEvent.seatsAvailable >= 2) {
      await prisma.$transaction(async (tx) => {
        await tx.event.update({
          where: { id: firstEvent.id },
          data: { seatsAvailable: { decrement: 2 } },
        });
        await tx.booking.create({
          data: {
            userId: patron.id,
            eventId: firstEvent.id,
            tickets: 2,
            totalPrice: new Prisma.Decimal('2998.00'),
            status: 'CONFIRMED',
          },
        });
      });
    }
  }

  console.log(
    `Seeded StageCraft database: admin=${admin.email}, patron=${patron.email}, events=${eventsData.length}`
  );
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
