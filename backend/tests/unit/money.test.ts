import { describe, it, expect } from 'vitest';
import {
  compareMoney,
  multiplyMoney,
  normalizeMoneyString,
} from '../../src/domain/utils/money';
import { ValidationError } from '../../src/domain/errors/AppError';

describe('Money Precision Helpers (Unit)', () => {
  it('normalizes numbers and decimal strings to exact 2-decimal strings', () => {
    expect(normalizeMoneyString(0)).toBe('0.00');
    expect(normalizeMoneyString(49)).toBe('49.00');
    expect(normalizeMoneyString(19.9)).toBe('19.90');
    expect(normalizeMoneyString(' 125.5 ')).toBe('125.50');
    expect(normalizeMoneyString('19.99')).toBe('19.99');
  });

  it('rejects negative values and more than 2 decimal places', () => {
    expect(() => normalizeMoneyString(-1)).toThrow(ValidationError);
    expect(() => normalizeMoneyString('12.345')).toThrow(ValidationError);
    expect(() => normalizeMoneyString('abc')).toThrow(ValidationError);
  });

  it('multiplies money without IEEE-754 floating-point drift', () => {
    expect(multiplyMoney('19.99', 3)).toBe('59.97');
    expect(multiplyMoney('0.10', 3)).toBe('0.30');
    expect(multiplyMoney('149.95', 7)).toBe('1049.65');
  });

  it('compares canonical money strings accurately', () => {
    expect(compareMoney('9.99', '10.00')).toBeLessThan(0);
    expect(compareMoney('100.00', '20.00')).toBeGreaterThan(0);
    expect(compareMoney('50.00', '50.00')).toBe(0);
  });
});
