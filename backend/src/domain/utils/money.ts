import { ValidationError } from '../errors/AppError';

const MONEY_PATTERN = /^\d+(?:\.\d{1,2})?$/;

export function parseMoneyToCents(input: string | number): number {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input < 0) {
      throw new ValidationError('Monetary amount must be a non-negative number');
    }
    const normalized = input.toString();
    if (!MONEY_PATTERN.test(normalized)) {
      throw new ValidationError(
        'Monetary amount must have at most 2 decimal places'
      );
    }
    return parseDecimalStringToCents(normalized);
  }

  const trimmed = input.trim();
  if (!MONEY_PATTERN.test(trimmed)) {
    throw new ValidationError(
      'Monetary amount must be a non-negative decimal with at most 2 decimal places'
    );
  }
  return parseDecimalStringToCents(trimmed);
}

function parseDecimalStringToCents(value: string): number {
  const [wholePart = '0', fractionalPart = ''] = value.split('.');
  const paddedFraction = fractionalPart.padEnd(2, '0');
  const cents = Number(wholePart) * 100 + Number(paddedFraction);
  if (!Number.isSafeInteger(cents)) {
    throw new ValidationError('Monetary amount exceeds supported precision');
  }
  return cents;
}

export function formatCentsToDecimal(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new ValidationError('Monetary cents must be a non-negative safe integer');
  }
  const whole = Math.floor(cents / 100);
  const fraction = cents % 100;
  return `${whole}.${String(fraction).padStart(2, '0')}`;
}

export function normalizeMoneyString(input: string | number): string {
  return formatCentsToDecimal(parseMoneyToCents(input));
}

export function multiplyMoney(
  unitPrice: string | number,
  quantity: number
): string {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new ValidationError('Quantity must be a non-negative whole integer');
  }
  const unitCents = parseMoneyToCents(unitPrice);
  return formatCentsToDecimal(unitCents * quantity);
}

export function compareMoney(
  first: string | number,
  second: string | number
): number {
  return parseMoneyToCents(first) - parseMoneyToCents(second);
}
