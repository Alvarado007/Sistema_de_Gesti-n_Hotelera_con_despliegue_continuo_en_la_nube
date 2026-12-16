import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  AdminDashboardResponse,
  CatalogRoomType,
  LowStockAlertItem,
  MonthlyCalendarResponse,
  QuoteResponse,
  ReservationRecord,
  RoomRecord,
  RoomStatus,
  RoomSupplyItem,
  RoomTypeRecord,
  SupplyCategory,
  VersionInfo,
} from '../models/hotel.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getVersion() {
    return this.http.get<VersionInfo>(`${this.baseUrl}/version`);
  }

  getCatalog(filters?: {
    checkIn?: string;
    checkOut?: string;
    guests?: number;
    roomTypeSlug?: string;
    minPrice?: number;
    maxPrice?: number;
  }) {
    let params = new HttpParams();
    if (filters?.checkIn) params = params.set('checkIn', filters.checkIn);
    if (filters?.checkOut) params = params.set('checkOut', filters.checkOut);
    if (filters?.guests) params = params.set('guests', String(filters.guests));
    if (filters?.roomTypeSlug)
      params = params.set('roomTypeSlug', filters.roomTypeSlug);
    if (filters?.minPrice !== undefined)
      params = params.set('minPrice', String(filters.minPrice));
    if (filters?.maxPrice !== undefined)
      params = params.set('maxPrice', String(filters.maxPrice));

    return this.http.get<CatalogRoomType[]>(`${this.baseUrl}/catalog`, {
      params,
    });
  }

  quoteReservation(roomId: string, checkIn: string, checkOut: string, guestsCount?: number) {
    let params = new HttpParams()
      .set('roomId', roomId)
      .set('checkIn', checkIn)
      .set('checkOut', checkOut);
    if (guestsCount) params = params.set('guestsCount', String(guestsCount));

    return this.http.get<QuoteResponse>(`${this.baseUrl}/reservations/quote`, {
      params,
    });
  }

  createReservation(payload: {
    roomId: string;
    checkIn: string;
    checkOut: string;
    guestsCount: number;
    specialRequests?: string;
  }) {
    return this.http.post<ReservationRecord>(
      `${this.baseUrl}/reservations`,
      payload,
    );
  }

  getMyReservations() {
    return this.http.get<ReservationRecord[]>(
      `${this.baseUrl}/reservations/my`,
    );
  }

  getAllReservations(status?: string) {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<ReservationRecord[]>(`${this.baseUrl}/reservations`, {
      params,
    });
  }

  cancelReservation(id: string, reason?: string) {
    return this.http.post<{
      reservation: ReservationRecord;
      cancellationPolicy: {
        freeCancellation: boolean;
        hoursUntilCheckIn: number;
        cancellationFee: number;
      };
    }>(`${this.baseUrl}/reservations/${id}/cancel`, { reason });
  }

  getMonthlyCalendar(year: number, month: number) {
    const params = new HttpParams()
      .set('year', String(year))
      .set('month', String(month));
    return this.http.get<MonthlyCalendarResponse>(
      `${this.baseUrl}/availability/calendar`,
      { params },
    );
  }

  checkIn(reservationId: string) {
    return this.http.post<ReservationRecord>(
      `${this.baseUrl}/reception/reservations/${reservationId}/check-in`,
      {},
    );
  }

  checkOut(reservationId: string) {
    return this.http.post<ReservationRecord>(
      `${this.baseUrl}/reception/reservations/${reservationId}/check-out`,
      {},
    );
  }

  changeRoom(reservationId: string, targetRoomId: string, reason?: string) {
    return this.http.post<ReservationRecord>(
      `${this.baseUrl}/reception/reservations/${reservationId}/change-room`,
      { targetRoomId, reason },
    );
  }

  downloadInvoicePdf(reservationId: string) {
    return this.http.get(
      `${this.baseUrl}/reception/reservations/${reservationId}/invoice-pdf`,
      { responseType: 'blob' },
    );
  }

  getRoomSupplies(roomId: string) {
    return this.http.get<{
      room: { id: string; number: string };
      items: RoomSupplyItem[];
    }>(`${this.baseUrl}/supplies/rooms/${roomId}`);
  }

  getLowStockAlerts() {
    return this.http.get<LowStockAlertItem[]>(
      `${this.baseUrl}/supplies/alerts`,
    );
  }

  upsertRoomSupply(
    roomId: string,
    payload: {
      name: string;
      category: SupplyCategory;
      quantity: number;
      minThreshold?: number;
      unitPrice?: number;
    },
  ) {
    return this.http.post<RoomSupplyItem>(
      `${this.baseUrl}/supplies/rooms/${roomId}`,
      payload,
    );
  }

  updateSupply(
    supplyId: string,
    payload: { quantity?: number; minThreshold?: number; unitPrice?: number },
  ) {
    return this.http.patch<RoomSupplyItem>(
      `${this.baseUrl}/supplies/${supplyId}`,
      payload,
    );
  }

  recordConsumption(payload: {
    reservationId: string;
    roomSupplyId: string;
    quantity: number;
  }) {
    return this.http.post(`${this.baseUrl}/supplies/consumptions`, payload);
  }

  getRoomTypes() {
    return this.http.get<RoomTypeRecord[]>(
      `${this.baseUrl}/inventory/room-types`,
    );
  }

  createRoomType(payload: Partial<RoomTypeRecord>) {
    return this.http.post<RoomTypeRecord>(
      `${this.baseUrl}/inventory/room-types`,
      payload,
    );
  }

  updateRoomType(id: string, payload: Partial<RoomTypeRecord>) {
    return this.http.patch<RoomTypeRecord>(
      `${this.baseUrl}/inventory/room-types/${id}`,
      payload,
    );
  }

  deleteRoomType(id: string) {
    return this.http.delete(`${this.baseUrl}/inventory/room-types/${id}`);
  }

  getRooms() {
    return this.http.get<RoomRecord[]>(`${this.baseUrl}/inventory/rooms`);
  }

  createRoom(payload: {
    number: string;
    floor: number;
    roomTypeId: string;
    status?: RoomStatus;
    notes?: string;
  }) {
    return this.http.post<RoomRecord>(
      `${this.baseUrl}/inventory/rooms`,
      payload,
    );
  }

  updateRoom(
    id: string,
    payload: {
      number?: string;
      floor?: number;
      roomTypeId?: string;
      status?: RoomStatus;
      notes?: string;
    },
  ) {
    return this.http.patch<RoomRecord>(
      `${this.baseUrl}/inventory/rooms/${id}`,
      payload,
    );
  }

  updateRoomStatus(id: string, status: RoomStatus, notes?: string) {
    return this.http.patch<RoomRecord>(
      `${this.baseUrl}/inventory/rooms/${id}/status`,
      { status, notes },
    );
  }

  deleteRoom(id: string) {
    return this.http.delete(`${this.baseUrl}/inventory/rooms/${id}`);
  }

  getAdminDashboard(days = 14) {
    return this.http.get<AdminDashboardResponse>(
      `${this.baseUrl}/analytics/dashboard`,
      { params: new HttpParams().set('days', String(days)) },
    );
  }
}
