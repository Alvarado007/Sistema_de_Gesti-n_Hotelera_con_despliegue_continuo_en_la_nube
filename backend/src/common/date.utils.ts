import { BadRequestException } from '@nestjs/common';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Parses a YYYY-MM-DD string into a UTC midnight Date instance.
 */
export function parseIsoDate(value: string, fieldName = 'date'): Date {
  if (!ISO_DATE_RE.test(value)) {
    throw new BadRequestException(
      `El campo ${fieldName} debe tener formato YYYY-MM-DD`,
    );
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new BadRequestException(`Fecha inválida en ${fieldName}: ${value}`);
  }
  return parsed;
}

/**
 * Parses and validates a check-in / check-out date pair, returning UTC dates and nights count.
 */
export function parseDateRange(
  checkInStr: string,
  checkOutStr: string,
): { checkIn: Date; checkOut: Date; nights: number } {
  const checkIn = parseIsoDate(checkInStr, 'checkIn');
  const checkOut = parseIsoDate(checkOutStr, 'checkOut');
  const nights = Math.round(
    (checkOut.getTime() - checkIn.getTime()) / MS_PER_DAY,
  );
  if (nights < 1) {
    throw new BadRequestException(
      'La fecha de salida (checkOut) debe ser posterior a la fecha de entrada (checkIn)',
    );
  }
  return { checkIn, checkOut, nights };
}

/**
 * Formats a Date into YYYY-MM-DD in UTC.
 */
export function formatIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
