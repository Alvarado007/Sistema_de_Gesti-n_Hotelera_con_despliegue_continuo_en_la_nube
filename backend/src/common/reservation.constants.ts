import { ReservationStatus } from '@prisma/client';

/**
 * Reservation statuses that block a room for a given date range.
 */
export const BLOCKING_RESERVATION_STATUSES: ReservationStatus[] = [
  ReservationStatus.PENDIENTE,
  ReservationStatus.CONFIRMADA,
  ReservationStatus.EN_CURSO,
];
