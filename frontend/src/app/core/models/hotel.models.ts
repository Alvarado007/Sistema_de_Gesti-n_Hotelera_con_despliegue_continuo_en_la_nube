export type Role = 'HUESPED' | 'RECEPCIONISTA' | 'ADMINISTRADOR';
export type RoomStatus =
  | 'DISPONIBLE'
  | 'OCUPADA'
  | 'EN_LIMPIEZA'
  | 'EN_MANTENIMIENTO';
export type ReservationStatus =
  | 'PENDIENTE'
  | 'CONFIRMADA'
  | 'EN_CURSO'
  | 'FINALIZADA'
  | 'CANCELADA';
export type SupplyCategory = 'TOALLA' | 'KIT_ASEO' | 'MINIBAR';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  documentId: string | null;
  role: Role;
  createdAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}

export interface RoomSummary {
  id: string;
  number: string;
  floor: number;
  status: RoomStatus;
}

export interface CatalogRoomType {
  id: string;
  name: string;
  slug: string;
  description: string;
  capacity: number;
  basePrice: number;
  sizeSqm: number;
  viewDescription: string | null;
  tint: string;
  amenities: string[];
  imageUrls: string[];
  availableRoomsCount: number;
  availableRooms: RoomSummary[];
  nights: number | null;
}

export interface RoomTypeRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  capacity: number;
  basePrice: number;
  sizeSqm: number;
  viewDescription: string | null;
  tint: string;
  amenities: string[];
  imageUrls: string[];
  isActive: boolean;
  _count?: { rooms: number };
}

export interface RoomRecord {
  id: string;
  number: string;
  floor: number;
  status: RoomStatus;
  notes: string | null;
  roomTypeId: string;
  roomType: RoomTypeRecord;
}

export interface MinibarConsumptionItem {
  id: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  consumedAt: string;
}

export interface ReservationRecord {
  id: string;
  code: string;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
  nights: number;
  baseAmount: number;
  highSeasonSurcharge: number;
  minibarTotal: number;
  cancellationFee: number;
  totalAmount: number;
  status: ReservationStatus;
  specialRequests: string | null;
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  roomId: string;
  room: RoomRecord;
  user?: {
    id: string;
    fullName: string;
    email: string;
    phone?: string | null;
    documentId?: string | null;
  };
  consumptions?: MinibarConsumptionItem[];
}

export interface QuoteResponse {
  roomId: string;
  roomNumber: string;
  roomTypeName: string;
  capacity: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  nightlyRate: number;
  regularNights: number;
  highSeasonNights: number;
  highSeasonSurchargeRate: number;
  baseAmount: number;
  highSeasonSurcharge: number;
  totalAmount: number;
}

export interface CalendarDayCell {
  day: number;
  date: string;
  status:
    | 'DISPONIBLE'
    | 'RESERVADA'
    | 'OCUPADA'
    | 'LIMPIEZA'
    | 'MANTENIMIENTO';
  reservation: {
    id: string;
    code: string;
    status: ReservationStatus;
    guestName: string;
    checkInDate: string;
    checkOutDate: string;
  } | null;
}

export interface MonthlyCalendarResponse {
  year: number;
  month: number;
  daysInMonth: number;
  rooms: {
    roomId: string;
    number: string;
    floor: number;
    operationalStatus: RoomStatus;
    roomType: { id: string; name: string; tint: string };
    days: CalendarDayCell[];
  }[];
}

export interface RoomSupplyItem {
  id: string;
  roomId: string;
  name: string;
  category: SupplyCategory;
  quantity: number;
  minThreshold: number;
  unitPrice: number;
  lowStock: boolean;
}

export interface LowStockAlertItem {
  id: string;
  roomId: string;
  roomNumber: string;
  floor: number;
  roomStatus: RoomStatus;
  name: string;
  category: SupplyCategory;
  quantity: number;
  minThreshold: number;
  unitPrice: number;
}

export interface AdminDashboardResponse {
  summary: {
    totalRooms: number;
    operationalRooms: number;
    todayOccupancyRate: number;
    totalAccumulatedRevenue: number;
    lowStockAlertsCount: number;
  };
  roomsByStatus: Record<RoomStatus, number>;
  reservationsByStatus: Record<ReservationStatus, number>;
  dailyOccupancy: {
    date: string;
    occupiedRooms: number;
    totalRooms: number;
    occupancyRate: number;
  }[];
  monthlyRevenue: {
    month: string;
    lodgingRevenue: number;
    minibarRevenue: number;
    cancellationRevenue: number;
    totalRevenue: number;
    reservationsCount: number;
  }[];
}

export interface VersionInfo {
  service: string;
  version: string;
  commit: string;
  environment: string;
}
