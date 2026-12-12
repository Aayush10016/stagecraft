export function parsePriceToCents(price: string | number): number {
  const normalized = typeof price === 'number' ? price.toFixed(2) : price.trim();
  const [whole = '0', fraction = ''] = normalized.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
}

export function formatCurrency(price: string | number): string {
  const cents = parsePriceToCents(price);
  const amount = cents / 100;
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function multiplyCurrency(
  unitPrice: string | number,
  quantity: number
): string {
  const unitCents = parsePriceToCents(unitPrice);
  const totalCents = unitCents * Math.max(0, quantity);
  return `₹${(totalCents / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatTicketDate(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatTicketTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZoneName: 'short',
  }).format(date);
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export interface BarcodeSegment {
  x: number;
  width: number;
}

export function generateBarcodeSegments(
  bookingId: string,
  eventCode: string
): { totalWidth: number; bars: BarcodeSegment[] } {
  const seed = `${bookingId}:${eventCode}`;
  let hash = 2166136261;
  for (let idx = 0; idx < seed.length; idx++) {
    hash ^= seed.charCodeAt(idx);
    hash = Math.imul(hash, 16777619);
  }

  const bars: BarcodeSegment[] = [];
  let cursor = 0;

  bars.push({ x: cursor, width: 2 });
  cursor += 4;
  bars.push({ x: cursor, width: 2 });
  cursor += 5;

  for (let i = 0; i < 28; i++) {
    hash ^= (hash << 13) | 0;
    hash ^= (hash >>> 17) | 0;
    hash ^= (hash << 5) | 0;
    const positive = hash >>> 0;
    const width = (positive % 3) + 1;
    const gap = ((positive >> 3) % 3) + 1.5;
    bars.push({ x: cursor, width });
    cursor += width + gap;
  }

  bars.push({ x: cursor, width: 2 });
  cursor += 4;
  bars.push({ x: cursor, width: 2 });
  cursor += 2;

  return { totalWidth: Math.ceil(cursor), bars };
}
