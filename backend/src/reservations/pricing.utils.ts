const MS_PER_HOUR = 1000 * 60 * 60;
const MS_PER_DAY = MS_PER_HOUR * 24;

export interface StayPricingInput {
  checkIn: Date;
  checkOut: Date;
  nightlyRate: number;
  highSeasonMonths?: number[];
  highSeasonSurchargeRate?: number;
}

export interface StayPricingBreakdown {
  nights: number;
  nightlyRate: number;
  regularNights: number;
  highSeasonNights: number;
  highSeasonSurchargeRate: number;
  baseAmount: number;
  highSeasonSurcharge: number;
  totalAmount: number;
}

export interface CancellationFeeResult {
  freeCancellation: boolean;
  hoursUntilCheckIn: number;
  cancellationFee: number;
}

/**
 * Parses comma-separated 1-based month numbers (e.g. "1,6,7,12").
 */
export function parseHighSeasonMonths(raw?: string): number[] {
  if (!raw || raw.trim().length === 0) {
    return [1, 6, 7, 12];
  }
  const parsed = raw
    .split(',')
    .map((item) => Number(item.trim()))
    .filter((month) => Number.isInteger(month) && month >= 1 && month <= 12);
  return parsed.length > 0 ? parsed : [1, 6, 7, 12];
}

/**
 * Calculates base amount, high-season surcharge night-by-night, and total stay cost.
 */
export function calculateStayPricing(
  input: StayPricingInput,
): StayPricingBreakdown {
  const highSeasonMonths = input.highSeasonMonths ?? [1, 6, 7, 12];
  const surchargeRate = input.highSeasonSurchargeRate ?? 0.2;

  const nights = Math.round(
    (input.checkOut.getTime() - input.checkIn.getTime()) / MS_PER_DAY,
  );

  let highSeasonNights = 0;
  for (let i = 0; i < nights; i++) {
    const nightDate = new Date(input.checkIn.getTime() + i * MS_PER_DAY);
    const month = nightDate.getUTCMonth() + 1;
    if (highSeasonMonths.includes(month)) {
      highSeasonNights++;
    }
  }

  const regularNights = nights - highSeasonNights;
  const baseAmount = Math.round(nights * input.nightlyRate * 100) / 100;
  const highSeasonSurcharge =
    Math.round(highSeasonNights * input.nightlyRate * surchargeRate * 100) /
    100;
  const totalAmount =
    Math.round((baseAmount + highSeasonSurcharge) * 100) / 100;

  return {
    nights,
    nightlyRate: input.nightlyRate,
    regularNights,
    highSeasonNights,
    highSeasonSurchargeRate: surchargeRate,
    baseAmount,
    highSeasonSurcharge,
    totalAmount,
  };
}

/**
 * Evaluates the 48-hour free cancellation rule:
 * - >= 48 hours before check-in: 0 fee (free cancellation).
 * - < 48 hours before check-in: 1 night base rate (capped at baseAmount).
 */
export function calculateCancellationFee(
  checkInDate: Date,
  nightlyRate: number,
  baseAmount: number,
  now: Date = new Date(),
): CancellationFeeResult {
  const hoursUntilCheckIn =
    (checkInDate.getTime() - now.getTime()) / MS_PER_HOUR;

  if (hoursUntilCheckIn >= 48) {
    return {
      freeCancellation: true,
      hoursUntilCheckIn: Math.round(hoursUntilCheckIn * 10) / 10,
      cancellationFee: 0,
    };
  }

  const fee = Math.min(baseAmount, Math.round(nightlyRate * 100) / 100);
  return {
    freeCancellation: false,
    hoursUntilCheckIn: Math.round(hoursUntilCheckIn * 10) / 10,
    cancellationFee: fee,
  };
}
