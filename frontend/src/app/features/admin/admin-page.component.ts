import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AdminDashboardResponse,
  ReservationStatus,
  RoomRecord,
  RoomStatus,
  RoomTypeRecord,
} from '../../core/models/hotel.models';
import { ApiService } from '../../core/services/api.service';
import { fadeSlideUp } from '../../shared/animations/route-animations';
import { RiseLinesComponent } from '../../shared/components/rise-lines.component';

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RiseLinesComponent],
  animations: [fadeSlideUp],
  template: `
    <section class="px-5 pt-28 pb-24 md:px-10 md:pt-32">
      <div class="mx-auto max-w-[1360px]">
        <div
          class="flex flex-col justify-between gap-4 border-b border-(--ink)/12 pb-8 md:flex-row md:items-end"
        >
          <div>
            <p class="font-mono text-[12px] text-(--azul)">
              PANEL ADMINISTRATIVO · RF-04 · RF-07
            </p>
            <h1
              class="font-display mt-2 text-[clamp(2.3rem,4.5vw,3.8rem)] leading-[0.98] tracking-[-0.03em]"
            >
              <app-rise-lines
                [lines]="['Analítica e', 'Inventario Hotelero.']"
                [accentIndices]="[1]"
              />
            </h1>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              (click)="activeTab.set('analytics')"
              class="rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors"
              [class.bg-(--azul)]="activeTab() === 'analytics'"
              [class.text-(--lime)]="activeTab() === 'analytics'"
              [class.border-(--azul)]="activeTab() === 'analytics'"
              [class.border-(--ink)/20]="activeTab() !== 'analytics'"
            >
              Métricas &amp; Ingresos
            </button>
            <button
              type="button"
              (click)="activeTab.set('roomTypes')"
              class="rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors"
              [class.bg-(--azul)]="activeTab() === 'roomTypes'"
              [class.text-(--lime)]="activeTab() === 'roomTypes'"
              [class.border-(--azul)]="activeTab() === 'roomTypes'"
              [class.border-(--ink)/20]="activeTab() !== 'roomTypes'"
            >
              Tipos de habitación
            </button>
            <button
              type="button"
              (click)="activeTab.set('rooms')"
              class="rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors"
              [class.bg-(--azul)]="activeTab() === 'rooms'"
              [class.text-(--lime)]="activeTab() === 'rooms'"
              [class.border-(--azul)]="activeTab() === 'rooms'"
              [class.border-(--ink)/20]="activeTab() !== 'rooms'"
            >
              Habitaciones
            </button>
          </div>
        </div>

        @if (feedbackMsg()) {
          <div
            @fadeSlideUp
            class="mt-6 rounded-[14px] border border-(--azul)/30 bg-(--azul)/10 px-4 py-3 text-[14px]"
          >
            {{ feedbackMsg() }}
          </div>
        }
        @if (errorMsg()) {
          <div
            @fadeSlideUp
            class="mt-6 rounded-[14px] border border-(--coral)/40 bg-(--coral)/10 px-4 py-3 text-[14px]"
          >
            {{ errorMsg() }}
          </div>
        }

        <!-- TAB 1: ANALYTICS -->
        @if (activeTab() === 'analytics' && dashboard(); as dash) {
          <div @fadeSlideUp class="mt-8 space-y-8">
            <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div class="at-card p-6">
                <p class="font-mono text-[11px] text-(--ink-soft)">
                  OCUPACIÓN HOY
                </p>
                <p
                  class="font-display mt-2 text-[40px] leading-none text-(--azul) tabular-nums"
                >
                  {{ dash.summary.todayOccupancyRate }}%
                </p>
                <p class="mt-2 text-[13px] text-(--ink-soft)">
                  {{ dash.summary.operationalRooms }} de
                  {{ dash.summary.totalRooms }} habitaciones operativas
                </p>
              </div>
              <div class="at-card p-6">
                <p class="font-mono text-[11px] text-(--ink-soft)">
                  INGRESOS ACUMULADOS
                </p>
                <p
                  class="font-display mt-2 text-[32px] leading-none text-(--ink) tabular-nums"
                >
                  \${{ dash.summary.totalAccumulatedRevenue | number: '1.0-0' }}
                </p>
                <p class="mt-2 text-[13px] text-(--ink-soft)">
                  COP (hospedaje + minibar + cargos)
                </p>
              </div>
              <div class="at-card p-6">
                <p class="font-mono text-[11px] text-(--ink-soft)">
                  RESERVAS ACTIVAS
                </p>
                <p
                  class="font-display mt-2 text-[40px] leading-none text-(--ink) tabular-nums"
                >
                  {{
                    dash.reservationsByStatus.CONFIRMADA +
                      dash.reservationsByStatus.EN_CURSO
                  }}
                </p>
                <p class="mt-2 text-[13px] text-(--ink-soft)">
                  {{ dash.reservationsByStatus.EN_CURSO }} en curso ·
                  {{ dash.reservationsByStatus.CONFIRMADA }} confirmadas
                </p>
              </div>
              <div class="at-card p-6">
                <p class="font-mono text-[11px] text-(--ink-soft)">
                  ALERTAS DE DOTACIÓN
                </p>
                <p
                  class="font-display mt-2 text-[40px] leading-none tabular-nums"
                  [class.text-(--coral)]="dash.summary.lowStockAlertsCount > 0"
                  [class.text-(--azul)]="dash.summary.lowStockAlertsCount === 0"
                >
                  {{ dash.summary.lowStockAlertsCount }}
                </p>
                <p class="mt-2 text-[13px] text-(--ink-soft)">
                  Ítems bajo umbral mínimo
                </p>
              </div>
            </div>

            <!-- Daily occupancy bar chart -->
            <div class="grid gap-8 lg:grid-cols-12">
              <div class="at-card p-6 lg:col-span-7">
                <h2 class="font-display text-[24px]">
                  Ocupación diaria (últimos 14 días)
                </h2>
                <div class="mt-6 flex h-52 items-end gap-2 border-b border-(--ink)/15 pb-2">
                  @for (point of dash.dailyOccupancy; track point.date) {
                    <div
                      class="group relative flex flex-1 flex-col items-center justify-end h-full"
                    >
                      <div
                        class="w-full rounded-t-[6px] bg-(--azul) transition-all duration-500 group-hover:bg-(--sun)"
                        [style.height.%]="Math.max(4, point.occupancyRate)"
                        [title]="
                          point.date +
                          ': ' +
                          point.occupancyRate +
                          '% (' +
                          point.occupiedRooms +
                          '/' +
                          point.totalRooms +
                          ')'
                        "
                      ></div>
                      <span
                        class="mt-2 font-mono text-[9.5px] text-(--ink-soft)"
                      >
                        {{ point.date.slice(8, 10) }}
                      </span>
                    </div>
                  }
                </div>
              </div>

              <!-- Reservations by status -->
              <div class="at-card p-6 lg:col-span-5">
                <h2 class="font-display text-[24px]">Reservas por estado</h2>
                <dl class="mt-5 divide-y divide-(--ink)/12">
                  @for (st of reservationStatuses; track st) {
                    <div class="flex items-center justify-between py-3 text-[14px]">
                      <dt class="font-mono text-(--ink-soft)">{{ st }}</dt>
                      <dd class="font-mono text-[16px] font-semibold tabular-nums">
                        {{ dash.reservationsByStatus[st] }}
                      </dd>
                    </div>
                  }
                </dl>
              </div>
            </div>

            <!-- Monthly accumulated revenue -->
            <div class="at-card p-6">
              <h2 class="font-display text-[24px]">
                Ingresos acumulados por mes
              </h2>
              @if (dash.monthlyRevenue.length === 0) {
                <p class="mt-3 text-[14px] text-(--ink-soft)">
                  Aún no hay ingresos registrados.
                </p>
              } @else {
                <div class="mt-4 overflow-x-auto">
                  <table class="w-full text-left text-[14px]">
                    <thead>
                      <tr class="border-b border-(--ink)/15 font-mono text-[11px] text-(--ink-soft)">
                        <th class="py-2.5">MES</th>
                        <th class="py-2.5">RESERVAS</th>
                        <th class="py-2.5">ALOJAMIENTO</th>
                        <th class="py-2.5">MINIBAR</th>
                        <th class="py-2.5">CARGOS CANCELACIÓN</th>
                        <th class="py-2.5 text-right">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-(--ink)/10">
                      @for (m of dash.monthlyRevenue; track m.month) {
                        <tr>
                          <td class="py-3 font-mono font-medium">{{ m.month }}</td>
                          <td class="py-3 font-mono tabular-nums">
                            {{ m.reservationsCount }}
                          </td>
                          <td class="py-3 font-mono tabular-nums">
                            \${{ m.lodgingRevenue | number: '1.0-0' }}
                          </td>
                          <td class="py-3 font-mono tabular-nums">
                            \${{ m.minibarRevenue | number: '1.0-0' }}
                          </td>
                          <td class="py-3 font-mono tabular-nums">
                            \${{ m.cancellationRevenue | number: '1.0-0' }}
                          </td>
                          <td class="py-3 text-right font-mono font-semibold text-(--azul) tabular-nums">
                            \${{ m.totalRevenue | number: '1.0-0' }} COP
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </div>
        }

        <!-- TAB 2: ROOM TYPES CRUD -->
        @if (activeTab() === 'roomTypes') {
          <div @fadeSlideUp class="mt-8 grid gap-8 lg:grid-cols-12">
            <div class="at-card p-6 lg:col-span-5">
              <h2 class="font-display text-[22px]">
                {{
                  editingRoomTypeId()
                    ? 'Editar tipo de habitación'
                    : 'Nuevo tipo de habitación'
                }}
              </h2>
              <form (ngSubmit)="saveRoomType()" class="mt-4 space-y-3">
                <label class="block">
                  <span class="block font-mono text-[11px] text-(--ink-soft)"
                    >Nombre</span
                  >
                  <input
                    type="text"
                    name="rtName"
                    required
                    [(ngModel)]="rtForm.name"
                    class="at-input mt-1"
                  />
                </label>
                <div class="grid grid-cols-3 gap-3">
                  <label class="block">
                    <span class="block font-mono text-[11px] text-(--ink-soft)"
                      >Capacidad</span
                    >
                    <input
                      type="number"
                      name="rtCapacity"
                      min="1"
                      required
                      [(ngModel)]="rtForm.capacity"
                      class="at-input mt-1"
                    />
                  </label>
                  <label class="block">
                    <span class="block font-mono text-[11px] text-(--ink-soft)"
                      >Tarifa base</span
                    >
                    <input
                      type="number"
                      name="rtPrice"
                      min="0"
                      required
                      [(ngModel)]="rtForm.basePrice"
                      class="at-input mt-1"
                    />
                  </label>
                  <label class="block">
                    <span class="block font-mono text-[11px] text-(--ink-soft)"
                      >Área (m²)</span
                    >
                    <input
                      type="number"
                      name="rtSize"
                      min="5"
                      [(ngModel)]="rtForm.sizeSqm"
                      class="at-input mt-1"
                    />
                  </label>
                </div>
                <label class="block">
                  <span class="block font-mono text-[11px] text-(--ink-soft)"
                    >Descripción</span
                  >
                  <textarea
                    rows="2"
                    name="rtDesc"
                    required
                    [(ngModel)]="rtForm.description"
                    class="at-input mt-1"
                  ></textarea>
                </label>
                <label class="block">
                  <span class="block font-mono text-[11px] text-(--ink-soft)"
                    >Amenidades (separadas por coma)</span
                  >
                  <input
                    type="text"
                    name="rtAmenities"
                    [(ngModel)]="rtAmenitiesCsv"
                    class="at-input mt-1"
                  />
                </label>
                <div class="flex gap-2 pt-2">
                  <button
                    type="submit"
                    class="flex-1 rounded-full bg-(--azul) py-2.5 text-[14px] font-medium text-(--lime)"
                  >
                    {{ editingRoomTypeId() ? 'Actualizar' : 'Crear categoría' }}
                  </button>
                  @if (editingRoomTypeId()) {
                    <button
                      type="button"
                      (click)="resetRoomTypeForm()"
                      class="rounded-full border border-(--ink)/20 px-4 py-2.5 text-[13px]"
                    >
                      Cancelar
                    </button>
                  }
                </div>
              </form>
            </div>

            <div class="space-y-4 lg:col-span-7">
              @for (rt of roomTypes(); track rt.id) {
                <article class="at-card flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <h3 class="font-display text-[22px]">{{ rt.name }}</h3>
                    <p class="font-mono text-[12px] text-(--ink-soft)">
                      Capacidad {{ rt.capacity }} · {{ rt.sizeSqm }} m² · \${{
                        rt.basePrice | number: '1.0-0'
                      }}
                      COP · {{ rt._count?.rooms ?? 0 }} hab.
                    </p>
                  </div>
                  <div class="flex gap-2">
                    <button
                      type="button"
                      (click)="editRoomType(rt)"
                      class="rounded-full border border-(--ink)/20 px-3.5 py-1.5 text-[12.5px] hover:bg-(--linen)"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      (click)="deleteRoomType(rt.id)"
                      class="rounded-full border border-(--coral)/40 px-3.5 py-1.5 text-[12.5px] text-(--coral) hover:bg-(--coral) hover:text-(--lime)"
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              }
            </div>
          </div>
        }

        <!-- TAB 3: ROOMS CRUD -->
        @if (activeTab() === 'rooms') {
          <div @fadeSlideUp class="mt-8 grid gap-8 lg:grid-cols-12">
            <div class="at-card p-6 lg:col-span-4">
              <h2 class="font-display text-[22px]">
                {{
                  editingRoomId() ? 'Editar habitación' : 'Nueva habitación'
                }}
              </h2>
              <form (ngSubmit)="saveRoom()" class="mt-4 space-y-3">
                <div class="grid grid-cols-2 gap-3">
                  <label class="block">
                    <span class="block font-mono text-[11px] text-(--ink-soft)"
                      >Número</span
                    >
                    <input
                      type="text"
                      name="roomNum"
                      required
                      [(ngModel)]="roomForm.number"
                      class="at-input mt-1"
                    />
                  </label>
                  <label class="block">
                    <span class="block font-mono text-[11px] text-(--ink-soft)"
                      >Piso</span
                    >
                    <input
                      type="number"
                      name="roomFloor"
                      min="1"
                      required
                      [(ngModel)]="roomForm.floor"
                      class="at-input mt-1"
                    />
                  </label>
                </div>
                <label class="block">
                  <span class="block font-mono text-[11px] text-(--ink-soft)"
                    >Tipo de habitación</span
                  >
                  <select
                    name="roomTypeId"
                    required
                    [(ngModel)]="roomForm.roomTypeId"
                    class="at-input mt-1"
                  >
                    @for (rt of roomTypes(); track rt.id) {
                      <option [value]="rt.id">{{ rt.name }}</option>
                    }
                  </select>
                </label>
                <label class="block">
                  <span class="block font-mono text-[11px] text-(--ink-soft)"
                    >Estado operativo</span
                  >
                  <select
                    name="roomStatus"
                    [(ngModel)]="roomForm.status"
                    class="at-input mt-1"
                  >
                    @for (st of roomStatuses; track st) {
                      <option [value]="st">{{ st }}</option>
                    }
                  </select>
                </label>
                <div class="flex gap-2 pt-2">
                  <button
                    type="submit"
                    class="flex-1 rounded-full bg-(--azul) py-2.5 text-[14px] font-medium text-(--lime)"
                  >
                    {{ editingRoomId() ? 'Guardar cambios' : 'Crear habitación' }}
                  </button>
                  @if (editingRoomId()) {
                    <button
                      type="button"
                      (click)="resetRoomForm()"
                      class="rounded-full border border-(--ink)/20 px-4 py-2.5 text-[13px]"
                    >
                      Cancelar
                    </button>
                  }
                </div>
              </form>
            </div>

            <div class="space-y-3 lg:col-span-8">
              @for (room of rooms(); track room.id) {
                <article
                  class="at-card flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <p class="font-display text-[20px]">
                      Habitación #{{ room.number }}
                      <span class="font-mono text-[12px] text-(--ink-soft)">
                        (Piso {{ room.floor }} · {{ room.roomType.name }})
                      </span>
                    </p>
                    <p class="font-mono text-[11.5px] text-(--azul)">
                      Estado: {{ room.status }}
                    </p>
                  </div>

                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      (click)="editRoom(room)"
                      class="rounded-full border border-(--ink)/20 px-3.5 py-1.5 text-[12.5px] hover:bg-(--linen)"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      (click)="deleteRoom(room.id)"
                      class="rounded-full border border-(--coral)/40 px-3.5 py-1.5 text-[12.5px] text-(--coral) hover:bg-(--coral) hover:text-(--lime)"
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              }
            </div>
          </div>
        }
      </div>
    </section>
  `,
})
export class AdminPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly Math = Math;

  readonly activeTab = signal<'analytics' | 'roomTypes' | 'rooms'>(
    'analytics',
  );
  readonly reservationStatuses: ReservationStatus[] = [
    'PENDIENTE',
    'CONFIRMADA',
    'EN_CURSO',
    'FINALIZADA',
    'CANCELADA',
  ];
  readonly roomStatuses: RoomStatus[] = [
    'DISPONIBLE',
    'OCUPADA',
    'EN_LIMPIEZA',
    'EN_MANTENIMIENTO',
  ];

  readonly dashboard = signal<AdminDashboardResponse | null>(null);
  readonly roomTypes = signal<RoomTypeRecord[]>([]);
  readonly rooms = signal<RoomRecord[]>([]);

  readonly editingRoomTypeId = signal<string | null>(null);
  rtForm = {
    name: '',
    capacity: 2,
    basePrice: 250000,
    sizeSqm: 30,
    description: '',
  };
  rtAmenitiesCsv = 'Wi-Fi, Aire acondicionado, Minibar';

  readonly editingRoomId = signal<string | null>(null);
  roomForm: {
    number: string;
    floor: number;
    roomTypeId: string;
    status: RoomStatus;
  } = {
    number: '',
    floor: 1,
    roomTypeId: '',
    status: 'DISPONIBLE',
  };

  readonly feedbackMsg = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);

  ngOnInit(): void {
    this.loadDashboard();
    this.loadInventory();
  }

  loadDashboard(): void {
    this.api.getAdminDashboard(14).subscribe({
      next: (d) => this.dashboard.set(d),
    });
  }

  loadInventory(): void {
    this.api.getRoomTypes().subscribe({
      next: (list) => {
        this.roomTypes.set(list);
        if (!this.roomForm.roomTypeId && list.length > 0) {
          this.roomForm.roomTypeId = list[0].id;
        }
      },
    });
    this.api.getRooms().subscribe({
      next: (list) => this.rooms.set(list),
    });
  }

  saveRoomType(): void {
    this.clearMessages();
    const amenities = this.rtAmenitiesCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      ...this.rtForm,
      amenities,
      imageUrls: ['/images/hero.webp'],
    };

    const editingId = this.editingRoomTypeId();
    const req = editingId
      ? this.api.updateRoomType(editingId, payload)
      : this.api.createRoomType(payload);

    req.subscribe({
      next: () => {
        this.feedbackMsg.set(
          editingId
            ? 'Tipo de habitación actualizado.'
            : 'Tipo de habitación creado.',
        );
        this.resetRoomTypeForm();
        this.loadInventory();
      },
      error: (err: { error?: { message?: string } }) =>
        this.errorMsg.set(
          err?.error?.message || 'Error guardando tipo de habitación.',
        ),
    });
  }

  editRoomType(rt: RoomTypeRecord): void {
    this.editingRoomTypeId.set(rt.id);
    this.rtForm = {
      name: rt.name,
      capacity: rt.capacity,
      basePrice: Number(rt.basePrice),
      sizeSqm: rt.sizeSqm,
      description: rt.description,
    };
    this.rtAmenitiesCsv = rt.amenities.join(', ');
  }

  deleteRoomType(id: string): void {
    this.clearMessages();
    this.api.deleteRoomType(id).subscribe({
      next: () => {
        this.feedbackMsg.set('Tipo de habitación eliminado.');
        this.loadInventory();
      },
      error: (err: { error?: { message?: string } }) =>
        this.errorMsg.set(
          err?.error?.message || 'No se puede eliminar este tipo de habitación.',
        ),
    });
  }

  resetRoomTypeForm(): void {
    this.editingRoomTypeId.set(null);
    this.rtForm = {
      name: '',
      capacity: 2,
      basePrice: 250000,
      sizeSqm: 30,
      description: '',
    };
    this.rtAmenitiesCsv = 'Wi-Fi, Aire acondicionado, Minibar';
  }

  saveRoom(): void {
    this.clearMessages();
    const editingId = this.editingRoomId();
    const req = editingId
      ? this.api.updateRoom(editingId, this.roomForm)
      : this.api.createRoom(this.roomForm);

    req.subscribe({
      next: () => {
        this.feedbackMsg.set(
          editingId ? 'Habitación actualizada.' : 'Habitación creada.',
        );
        this.resetRoomForm();
        this.loadInventory();
        this.loadDashboard();
      },
      error: (err: { error?: { message?: string } }) =>
        this.errorMsg.set(err?.error?.message || 'Error guardando habitación.'),
    });
  }

  editRoom(room: RoomRecord): void {
    this.editingRoomId.set(room.id);
    this.roomForm = {
      number: room.number,
      floor: room.floor,
      roomTypeId: room.roomTypeId,
      status: room.status,
    };
  }

  deleteRoom(id: string): void {
    this.clearMessages();
    this.api.deleteRoom(id).subscribe({
      next: () => {
        this.feedbackMsg.set('Habitación eliminada.');
        this.loadInventory();
        this.loadDashboard();
      },
      error: (err: { error?: { message?: string } }) =>
        this.errorMsg.set(
          err?.error?.message || 'No se puede eliminar la habitación.',
        ),
    });
  }

  resetRoomForm(): void {
    this.editingRoomId.set(null);
    this.roomForm = {
      number: '',
      floor: 1,
      roomTypeId: this.roomTypes()[0]?.id ?? '',
      status: 'DISPONIBLE',
    };
  }

  private clearMessages(): void {
    this.feedbackMsg.set(null);
    this.errorMsg.set(null);
  }
}
