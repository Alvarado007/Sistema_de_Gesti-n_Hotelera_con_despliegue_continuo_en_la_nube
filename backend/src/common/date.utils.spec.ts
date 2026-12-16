import { BadRequestException } from '@nestjs/common';
import { formatIsoDate, parseDateRange, parseIsoDate } from './date.utils';

describe('date.utils', () => {
  it('parses valid YYYY-MM-DD dates and formats them back identically', () => {
    const parsed = parseIsoDate('2026-12-07');
    expect(formatIsoDate(parsed)).toBe('2026-12-07');
  });

  it('rejects malformed or impossible calendar dates', () => {
    expect(() => parseIsoDate('12/07/2026')).toThrow(BadRequestException);
    expect(() => parseIsoDate('2026-02-30')).toThrow(BadRequestException);
  });

  it('validates check-out > check-in and computes nights', () => {
    const range = parseDateRange('2026-12-10', '2026-12-14');
    expect(range.nights).toBe(4);
    expect(() => parseDateRange('2026-12-10', '2026-12-10')).toThrow(
      BadRequestException,
    );
  });
});
