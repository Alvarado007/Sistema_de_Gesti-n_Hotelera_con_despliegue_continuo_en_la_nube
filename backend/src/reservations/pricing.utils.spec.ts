import {
  calculateCancellationFee,
  calculateStayPricing,
  parseHighSeasonMonths,
} from './pricing.utils';

describe('pricing.utils', () => {
  it('parses configured high season months and falls back cleanly', () => {
    expect(parseHighSeasonMonths('6, 7, 12')).toEqual([6, 7, 12]);
    expect(parseHighSeasonMonths('')).toEqual([1, 6, 7, 12]);
    expect(parseHighSeasonMonths('invalid')).toEqual([1, 6, 7, 12]);
  });

  it('calculates regular and high-season nights accurately across month boundaries', () => {
    // 2026-11-30 (Nov, regular) + 2026-12-01 (Dec, high season) = 2 nights
    const pricing = calculateStayPricing({
      checkIn: new Date(Date.UTC(2026, 10, 30)),
      checkOut: new Date(Date.UTC(2026, 11, 2)),
      nightlyRate: 200000,
      highSeasonMonths: [12],
      highSeasonSurchargeRate: 0.2,
    });

    expect(pricing.nights).toBe(2);
    expect(pricing.regularNights).toBe(1);
    expect(pricing.highSeasonNights).toBe(1);
    expect(pricing.baseAmount).toBe(400000);
    expect(pricing.highSeasonSurcharge).toBe(40000);
    expect(pricing.totalAmount).toBe(440000);
  });

  it('applies free cancellation when >= 48 hours before check-in', () => {
    const checkIn = new Date(Date.UTC(2026, 11, 20));
    const now = new Date(Date.UTC(2026, 11, 17)); // 72h before

    const policy = calculateCancellationFee(checkIn, 240000, 720000, now);
    expect(policy.freeCancellation).toBe(true);
    expect(policy.cancellationFee).toBe(0);
    expect(policy.hoursUntilCheckIn).toBe(72);
  });

  it('charges 1 night fee when cancelling < 48 hours before check-in', () => {
    const checkIn = new Date(Date.UTC(2026, 11, 20));
    const now = new Date(Date.UTC(2026, 11, 19)); // 24h before

    const policy = calculateCancellationFee(checkIn, 240000, 720000, now);
    expect(policy.freeCancellation).toBe(false);
    expect(policy.cancellationFee).toBe(240000);
    expect(policy.hoursUntilCheckIn).toBe(24);
  });
});
