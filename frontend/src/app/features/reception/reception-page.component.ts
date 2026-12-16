import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LowStockAlertItem,
  MonthlyCalendarResponse,
  ReservationRecord,
  RoomRecord,
  RoomStatus,
  RoomSupplyItem,
} from '../../core/models/hotel.models';
import { ApiService } from '../../core/services/api.service';
import { fadeSlideUp } from '../../shared/animations/route-animations';
import { RiseLinesComponent } from '../../shared/components/rise-lines.component';

@Component({
  selector: 'app-reception-page',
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
              OPERACIÓN HOTELERA · RF-02 · RF-05 · RF-06
            </p>
            <h1
              class="font-display mt-2 text-[clamp(2.3rem,4.5vw,3.8rem)] leading-[0.98] tracking-[-0.03em]"
            >
              <app-rise-lines
                [lines]="['Módulo de', 'Recepción y Dotación.']"
                [accentIndices]="[1]"
              />
            </h1>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              (click)="activeTab.set('operations')"
              class="rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors"
              [class.bg-(--azul)]="activeTab() === 'operations'"
              [class.text-(--lime)]="activeTab() === 'operations'"
              [class.border-(--azul)]="activeTab() === 'operations'"
              [class.border-(--ink)/20]="activeTab() !== 'operations'"
            >
              Check-in / Check-out
            </button>
            <button
              type="button"
              (click)="activeTab.set('calendar')"
              class="rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors"
              [class.bg-(--azul)]="activeTab() === 'calendar'"
              [class.text-(--lime)]="activeTab() === 'calendar'"
              [class.border-(--azul)]="activeTab() === 'calendar'"
              [class.border-(--ink)/20]="activeTab() !== 'calendar'"
            >
              Calendario mensual
            </button>
            <button
              type="button"
              (click)="activeTab.set('supplies')"
              class="rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors"
              [class.bg-(--azul)]="activeTab() === 'supplies'"
              [class.text-(--lime)]="activeTab() === 'supplies'"
              [class.border-(--azul)]="activeTab() === 'supplies'"
              [class.border-(--ink)/20]="activeTab() !== 'supplies'"
            >
              Dotación &amp; Minibar
              @if (alerts().length > 0) {
                <span
                  class="ml-1.5 rounded-full bg-(--coral) px-2 py-0.5 font-mono text-[11px] text-(--lime)"
                >
                  {{ alerts().length }}
                </span>
              }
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

        <!-- TAB 1: OPERATIONS (CHECK-IN, CHECK-OUT, ROOM CHANGE, PDF) -->
        @if (activeTab() === 'operations') {
          <div @fadeSlideUp class="mt-8 space-y-6">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex flex-wrap gap-2">
                @for (st of statusFilters; track st) {
                  <button
                    type="button"
                    (click)="statusFilter.set(st)"
                    class="rounded-full border px-3.5 py-1.5 font-mono text-[12px] transition-colors"
                    [class.bg-(--ink)]="statusFilter() === st"
                    [class.text-(--lime)]="statusFilter() === st"
                    [class.border-(--ink)]="statusFilter() === st"
                    [class.border-(--ink)/15]="statusFilter() !== st"
                  >
                    {{ st === 'ALL' ? 'TODAS' : st }}
                  </button>
                }
              </div>
              <button
                type="button"
                (click)="refreshAll()"
                class="rounded-full border border-(--ink)/20 px-4 py-1.5 text-[13px] hover:bg-(--linen)"
              >
                Actualizar
              </button>
            </div>

            @if (filteredReservations().length === 0) {
              <div class="at-card p-8 text-center text-(--ink-soft)">
                No hay reservas en el filtro seleccionado.
              </div>
            } @else {
              <div class="space-y-4">
                @for (res of filteredReservations(); track res.id) {
                  <article class="at-card p-5">
                    <div
                      class="flex flex-wrap items-start justify-between gap-4 border-b border-(--ink)/10 pb-3"
                    >
                      <div>
                        <div class="flex items-center gap-2.5">
                          <span class="font-mono text-[13px] font-medium text-(--azul)">
                            {{ res.code }}
                          </span>
                          <span
                            class="rounded-full border border-(--ink)/15 bg-(--lime) px-2.5 py-0.5 font-mono text-[11px]"
                          >
                            {{ res.status }}
                          </span>
                        </div>
                        <h2 class="font-display mt-1 text-[22px]">
                          {{ res.user?.fullName || 'Huésped' }} · Hab. #{{
                            res.room.number
                          }}
                          ({{ res.room.roomType.name }})
                        </h2>
                        <p class="font-mono text-[12px] text-(--ink-soft)">
                          {{ res.checkInDate.slice(0, 10) }} →
                          {{ res.checkOutDate.slice(0, 10) }} ({{ res.nights }}
                          noches) · {{ res.guestsCount }} huésped(es)
                        </p>
                      </div>

                      <div class="text-right">
                        <p class="font-mono text-[17px] font-semibold">
                          \${{ res.totalAmount | number: '1.0-0' }} COP
                        </p>
                        @if (+res.minibarTotal > 0) {
                          <p class="font-mono text-[11.5px] text-(--azul)">
                            Incluye minibar \${{
                              res.minibarTotal | number: '1.0-0'
                            }}
                          </p>
                        }
                      </div>
                    </div>

                    <div class="mt-4 flex flex-wrap items-center gap-2.5">
                      @if (res.status === 'CONFIRMADA') {
                        <button
                          type="button"
                          (click)="doCheckIn(res.id)"
                          class="rounded-full bg-(--sun) px-4 py-2 text-[13px] font-semibold text-(--ink) hover:bg-(--azul) hover:text-(--lime)"
                        >
                          Realizar Check-in
                        </button>
                      }
                      @if (res.status === 'EN_CURSO') {
                        <button
                          type="button"
                          (click)="doCheckOut(res.id)"
                          class="rounded-full bg-(--azul) px-4 py-2 text-[13px] font-medium text-(--lime) hover:bg-(--ink)"
                        >
                          Realizar Check-out
                        </button>
                      }
                      @if (
                        res.status === 'CONFIRMADA' || res.status === 'EN_CURSO'
                      ) {
                        <button
                          type="button"
                          (click)="openRoomChange(res)"
                          class="rounded-full border border-(--ink)/20 px-4 py-2 text-[13px] hover:bg-(--linen)"
                        >
                          Cambiar habitación
                        </button>
                      }
                      <button
                        type="button"
                        (click)="downloadPdf(res.id)"
                        class="rounded-full border border-(--ink)/20 px-4 py-2 text-[13px] hover:bg-(--linen)"
                      >
                        Descargar cuenta PDF
                      </button>
                    </div>

                    @if (changingRoomFor()?.id === res.id) {
                      <div
                        class="mt-4 flex flex-wrap items-end gap-3 rounded-[14px] border border-(--ink)/12 bg-(--lime) p-4"
                      >
                        <label class="block min-w-[200px] flex-1">
                          <span
                            class="block font-mono text-[11px] text-(--ink-soft)"
                            >Habitación destino</span
                          >
                          <select
                            [(ngModel)]="targetRoomId"
                            class="at-input mt-1"
                          >
                            <option value="">Selecciona habitación...</option>
                            @for (r of rooms(); track r.id) {
                              @if (
                                r.id !== res.roomId &&
                                r.status !== 'EN_MANTENIMIENTO'
                              ) {
                                <option [value]="r.id">
                                  #{{ r.number }} — {{ r.roomType.name }} ({{
                                    r.status
                                  }})
                                </option>
                              }
                            }
                          </select>
                        </label>
                        <label class="block min-w-[200px] flex-1">
                          <span
                            class="block font-mono text-[11px] text-(--ink-soft)"
                            >Motivo</span
                          >
                          <input
                            type="text"
                            [(ngModel)]="changeReason"
                            placeholder="Ej. Solicitud de piso alto"
                            class="at-input mt-1"
                          />
                        </label>
                        <button
                          type="button"
                          [disabled]="!targetRoomId"
                          (click)="confirmRoomChange(res.id)"
                          class="h-[42px] rounded-full bg-(--azul) px-5 text-[13px] font-medium text-(--lime) disabled:opacity-40"
                        >
                          Aplicar cambio
                        </button>
                        <button
                          type="button"
                          (click)="changingRoomFor.set(null)"
                          class="h-[42px] rounded-full border border-(--ink)/20 px-4 text-[13px]"
                        >
                          Cancelar
                        </button>
                      </div>
                    }
                  </article>
                }
              </div>
            }
          </div>
        }

        <!-- TAB 2: MONTHLY OCCUPANCY CALENDAR -->
        @if (activeTab() === 'calendar') {
          <div @fadeSlideUp class="mt-8 space-y-6">
            <div class="at-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div class="flex items-center gap-3">
                <button
                  type="button"
                  (click)="shiftMonth(-1)"
                  class="grid h-10 w-10 place-items-center rounded-full border border-(--ink)/20 hover:bg-(--linen)"
                  aria-label="Mes anterior"
                >
                  ←
                </button>
                <h2 class="font-display text-[24px]">
                  {{ monthLabel() }} {{ calendarYear() }}
                </h2>
                <button
                  type="button"
                  (click)="shiftMonth(1)"
                  class="grid h-10 w-10 place-items-center rounded-full border border-(--ink)/20 hover:bg-(--linen)"
                  aria-label="Mes siguiente"
                >
                  →
                </button>
              </div>

              <div class="flex flex-wrap gap-3 font-mono text-[11px]">
                <span class="flex items-center gap-1.5">
                  <span class="h-3 w-3 rounded bg-[#d9ead3] border border-(--ink)/15"></span>
                  Disponible
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="h-3 w-3 rounded bg-(--sun)"></span>
                  Reservada
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="h-3 w-3 rounded bg-(--azul)"></span>
                  Ocupada
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="h-3 w-3 rounded bg-(--linen) border border-(--ink)/20"></span>
                  Limpieza
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="h-3 w-3 rounded bg-(--coral)"></span>
                  Mantenimiento
                </span>
              </div>
            </div>

            @if (calendar(); as cal) {
              <div class="at-card overflow-x-auto p-4">
                <table class="w-full border-collapse text-left font-mono text-[11px]">
                  <thead>
                    <tr class="border-b border-(--ink)/15">
                      <th class="sticky left-0 bg-[#fffaf0] py-2 pr-4">Hab.</th>
                      @for (d of dayNumbers(); track d) {
                        <th class="min-w-[28px] py-2 text-center text-(--ink-soft)">
                          {{ d }}
                        </th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of cal.rooms; track row.roomId) {
                      <tr class="border-b border-(--ink)/10 last:border-b-0">
                        <td
                          class="sticky left-0 bg-[#fffaf0] py-2 pr-4 font-medium whitespace-nowrap"
                        >
                          #{{ row.number }}
                          <span class="text-(--ink-soft)">{{
                            row.roomType.name.split(' ')[0]
                          }}</span>
                        </td>
                        @for (cell of row.days; track cell.day) {
                          <td class="p-0.5 text-center">
                            <div
                              class="mx-auto h-6 w-6 rounded-[4px] border border-(--ink)/10"
                              [title]="
                                cell.date +
                                ' · ' +
                                cell.status +
                                (cell.reservation
                                  ? ' (' +
                                    cell.reservation.code +
                                    ' - ' +
                                    cell.reservation.guestName +
                                    ')'
                                  : '')
                              "
                              [style.backgroundColor]="cellColor(cell.status)"
                            ></div>
                          </td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        }

        <!-- TAB 3: SUPPLIES & MINIBAR -->
        @if (activeTab() === 'supplies') {
          <div @fadeSlideUp class="mt-8 grid gap-8 lg:grid-cols-12">
            <!-- Left: Low stock alerts + charge minibar -->
            <div class="space-y-6 lg:col-span-5">
              <div class="at-card p-6">
                <h2 class="font-display text-[22px]">
                  Alertas de existencias bajas
                </h2>
                @if (alerts().length === 0) {
                  <p class="mt-3 text-[14px] text-(--ink-soft)">
                    Todas las habitaciones cuentan con dotación por encima del
                    umbral mínimo.
                  </p>
                } @else {
                  <ul class="mt-4 divide-y divide-(--ink)/12">
                    @for (al of alerts(); track al.id) {
                      <li class="flex items-center justify-between py-2.5 text-[13.5px]">
                        <div>
                          <span class="font-mono font-medium text-(--coral)">
                            Hab. #{{ al.roomNumber }}
                          </span>
                          · {{ al.name }}
                        </div>
                        <span class="font-mono text-[12px]">
                          {{ al.quantity }} / mín {{ al.minThreshold }}
                        </span>
                      </li>
                    }
                  </ul>
                }
              </div>

              <div class="at-card p-6">
                <h2 class="font-display text-[22px]">
                  Cargar consumo de minibar
                </h2>
                <p class="mt-1 text-[13px] text-(--ink-soft)">
                  Descuenta del inventario de la habitación y suma al folio de
                  la reserva EN_CURSO.
                </p>

                <div class="mt-4 space-y-3">
                  <label class="block">
                    <span class="block font-mono text-[11px] text-(--ink-soft)"
                      >Reserva activa (EN_CURSO)</span
                    >
                    <select
                      [(ngModel)]="consumptionReservationId"
                      (ngModelChange)="onSelectConsumptionReservation($event)"
                      class="at-input mt-1"
                    >
                      <option value="">Selecciona huésped en curso...</option>
                      @for (res of inCourseReservations(); track res.id) {
                        <option [value]="res.id">
                          #{{ res.room.number }} · {{ res.code }} ({{
                            res.user?.fullName
                          }})
                        </option>
                      }
                    </select>
                  </label>

                  <label class="block">
                    <span class="block font-mono text-[11px] text-(--ink-soft)"
                      >Producto de habitación</span
                    >
                    <select
                      [(ngModel)]="consumptionSupplyId"
                      class="at-input mt-1"
                    >
                      <option value="">Selecciona ítem...</option>
                      @for (item of roomSupplies(); track item.id) {
                        @if (item.category === 'MINIBAR') {
                          <option [value]="item.id">
                            {{ item.name }} (Stock: {{ item.quantity }} · \${{
                              item.unitPrice | number: '1.0-0'
                            }})
                          </option>
                        }
                      }
                    </select>
                  </label>

                  <label class="block">
                    <span class="block font-mono text-[11px] text-(--ink-soft)"
                      >Cantidad</span
                    >
                    <input
                      type="number"
                      min="1"
                      [(ngModel)]="consumptionQty"
                      class="at-input mt-1"
                    />
                  </label>

                  <button
                    type="button"
                    [disabled]="
                      !consumptionReservationId || !consumptionSupplyId
                    "
                    (click)="submitConsumption()"
                    class="w-full rounded-full bg-(--sun) py-2.5 text-[14px] font-semibold text-(--ink) hover:bg-(--azul) hover:text-(--lime) disabled:opacity-40"
                  >
                    Registrar consumo
                  </button>
                </div>
              </div>
            </div>

            <!-- Right: Room supply inventory & restock -->
            <div class="lg:col-span-7">
              <div class="at-card p-6">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <h2 class="font-display text-[22px]">
                    Dotación por habitación
                  </h2>
                  <div class="flex items-center gap-2">
                    <select
                      [ngModel]="selectedSupplyRoomId()"
                      (ngModelChange)="loadRoomSupplies($event)"
                      class="at-input w-auto!"
                    >
                      @for (r of rooms(); track r.id) {
                        <option [value]="r.id">
                          Hab. #{{ r.number }} ({{ r.status }})
                        </option>
                      }
                    </select>
                  </div>
                </div>

                @if (selectedRoomObj(); as roomObj) {
                  <div
                    class="mt-4 flex flex-wrap items-center gap-2 border-b border-(--ink)/12 pb-4"
                  >
                    <span class="font-mono text-[12px] text-(--ink-soft)">
                      Estado operativo:
                    </span>
                    @for (st of roomStatuses; track st) {
                      <button
                        type="button"
                        (click)="setRoomStatus(roomObj.id, st)"
                        class="rounded-full border px-3 py-1 font-mono text-[11px]"
                        [class.bg-(--azul)]="roomObj.status === st"
                        [class.text-(--lime)]="roomObj.status === st"
                        [class.border-(--azul)]="roomObj.status === st"
                        [class.border-(--ink)/15]="roomObj.status !== st"
                      >
                        {{ st }}
                      </button>
                    }
                  </div>
                }

                <div class="mt-4 divide-y divide-(--ink)/10">
                  @for (item of roomSupplies(); track item.id) {
                    <div class="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p class="font-medium">
                          {{ item.name }}
                          @if (item.lowStock) {
                            <span
                              class="ml-2 rounded-full bg-(--coral)/15 px-2 py-0.5 font-mono text-[10.5px] text-(--coral)"
                            >
                              STOCK BAJO
                            </span>
                          }
                        </p>
                        <p class="font-mono text-[12px] text-(--ink-soft)">
                          {{ item.category }} · Mín: {{ item.minThreshold }} ·
                          Precio: \${{ item.unitPrice | number: '1.0-0' }}
                        </p>
                      </div>

                      <div class="flex items-center gap-2">
                        <button
                          type="button"
                          (click)="adjustSupply(item, -1)"
                          [disabled]="item.quantity <= 0"
                          class="grid h-8 w-8 place-items-center rounded-full border border-(--ink)/20 disabled:opacity-30"
                        >
                          −
                        </button>
                        <span class="w-8 text-center font-mono text-[15px]">
                          {{ item.quantity }}
                        </span>
                        <button
                          type="button"
                          (click)="adjustSupply(item, 1)"
                          class="grid h-8 w-8 place-items-center rounded-full border border-(--ink)/20"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        }
      </div>
    </section>
  `,
})
export class ReceptionPageComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly activeTab = signal<'operations' | 'calendar' | 'supplies'>(
    'operations',
  );
  readonly statusFilters = [
    'ALL',
    'CONFIRMADA',
    'EN_CURSO',
    'FINALIZADA',
    'CANCELADA',
  ] as const;
  readonly roomStatuses: RoomStatus[] = [
    'DISPONIBLE',
    'OCUPADA',
    'EN_LIMPIEZA',
    'EN_MANTENIMIENTO',
  ];

  readonly statusFilter = signal<string>('ALL');
  readonly reservations = signal<ReservationRecord[]>([]);
  readonly rooms = signal<RoomRecord[]>([]);
  readonly alerts = signal<LowStockAlertItem[]>([]);
  readonly roomSupplies = signal<RoomSupplyItem[]>([]);
  readonly selectedSupplyRoomId = signal<string>('');

  readonly calendarYear = signal(new Date().getUTCFullYear());
  readonly calendarMonth = signal(new Date().getUTCMonth() + 1);
  readonly calendar = signal<MonthlyCalendarResponse | null>(null);

  readonly changingRoomFor = signal<ReservationRecord | null>(null);
  targetRoomId = '';
  changeReason = '';

  consumptionReservationId = '';
  consumptionSupplyId = '';
  consumptionQty = 1;

  readonly feedbackMsg = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);

  readonly filteredReservations = computed(() => {
    const f = this.statusFilter();
    return f === 'ALL'
      ? this.reservations()
      : this.reservations().filter((r) => r.status === f);
  });

  readonly inCourseReservations = computed(() =>
    this.reservations().filter((r) => r.status === 'EN_CURSO'),
  );

  readonly selectedRoomObj = computed(() =>
    this.rooms().find((r) => r.id === this.selectedSupplyRoomId()),
  );

  readonly dayNumbers = computed(() => {
    const count = this.calendar()?.daysInMonth ?? 30;
    return Array.from({ length: count }, (_, i) => i + 1);
  });

  readonly monthLabel = computed(() =>
    new Date(
      Date.UTC(this.calendarYear(), this.calendarMonth() - 1, 1),
    ).toLocaleDateString('es-ES', { month: 'long', timeZone: 'UTC' }),
  );

  ngOnInit(): void {
    this.refreshAll();
    this.loadCalendar();
  }

  refreshAll(): void {
    this.api.getAllReservations().subscribe({
      next: (list) => this.reservations.set(list),
    });
    this.api.getRooms().subscribe({
      next: (list) => {
        this.rooms.set(list);
        if (!this.selectedSupplyRoomId() && list.length > 0) {
          this.loadRoomSupplies(list[0].id);
        }
      },
    });
    this.api.getLowStockAlerts().subscribe({
      next: (list) => this.alerts.set(list),
    });
  }

  loadCalendar(): void {
    this.api
      .getMonthlyCalendar(this.calendarYear(), this.calendarMonth())
      .subscribe({
        next: (cal) => this.calendar.set(cal),
      });
  }

  shiftMonth(delta: number): void {
    let m = this.calendarMonth() + delta;
    let y = this.calendarYear();
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    this.calendarYear.set(y);
    this.calendarMonth.set(m);
    this.loadCalendar();
  }

  cellColor(status: string): string {
    switch (status) {
      case 'OCUPADA':
        return '#1e4aa0';
      case 'RESERVADA':
        return '#f4b63f';
      case 'MANTENIMIENTO':
        return '#e2683c';
      case 'LIMPIEZA':
        return '#e9dfcc';
      default:
        return '#d9ead3';
    }
  }

  doCheckIn(id: string): void {
    this.clearMessages();
    this.api.checkIn(id).subscribe({
      next: (updated) => {
        this.feedbackMsg.set(
          `Check-in registrado para ${updated.code} (Hab. #${updated.room.number}).`,
        );
        this.refreshAll();
        this.loadCalendar();
      },
      error: (err: { error?: { message?: string } }) =>
        this.errorMsg.set(err?.error?.message || 'Error en check-in.'),
    });
  }

  doCheckOut(id: string): void {
    this.clearMessages();
    this.api.checkOut(id).subscribe({
      next: (updated) => {
        this.feedbackMsg.set(
          `Check-out completado para ${updated.code}. Habitación marcada EN_LIMPIEZA.`,
        );
        this.refreshAll();
        this.loadCalendar();
      },
      error: (err: { error?: { message?: string } }) =>
        this.errorMsg.set(err?.error?.message || 'Error en check-out.'),
    });
  }

  openRoomChange(res: ReservationRecord): void {
    this.changingRoomFor.set(res);
    this.targetRoomId = '';
    this.changeReason = '';
  }

  confirmRoomChange(reservationId: string): void {
    if (!this.targetRoomId) return;
    this.clearMessages();
    this.api
      .changeRoom(reservationId, this.targetRoomId, this.changeReason)
      .subscribe({
        next: (updated) => {
          this.feedbackMsg.set(
            `Reserva ${updated.code} reasignada a habitación #${updated.room.number}.`,
          );
          this.changingRoomFor.set(null);
          this.refreshAll();
          this.loadCalendar();
        },
        error: (err: { error?: { message?: string } }) =>
          this.errorMsg.set(
            err?.error?.message || 'No se pudo cambiar la habitación.',
          ),
      });
  }

  downloadPdf(reservationId: string): void {
    this.api.downloadInvoicePdf(reservationId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
    });
  }

  loadRoomSupplies(roomId: string): void {
    this.selectedSupplyRoomId.set(roomId);
    this.api.getRoomSupplies(roomId).subscribe({
      next: (res) => this.roomSupplies.set(res.items),
    });
  }

  onSelectConsumptionReservation(reservationId: string): void {
    const res = this.reservations().find((r) => r.id === reservationId);
    if (res) {
      this.loadRoomSupplies(res.roomId);
      this.consumptionSupplyId = '';
    }
  }

  adjustSupply(item: RoomSupplyItem, delta: number): void {
    const nextQty = Math.max(0, item.quantity + delta);
    this.api.updateSupply(item.id, { quantity: nextQty }).subscribe({
      next: () => {
        this.loadRoomSupplies(item.roomId);
        this.api.getLowStockAlerts().subscribe({
          next: (list) => this.alerts.set(list),
        });
      },
    });
  }

  submitConsumption(): void {
    if (!this.consumptionReservationId || !this.consumptionSupplyId) return;
    this.clearMessages();
    this.api
      .recordConsumption({
        reservationId: this.consumptionReservationId,
        roomSupplyId: this.consumptionSupplyId,
        quantity: this.consumptionQty,
      })
      .subscribe({
        next: () => {
          this.feedbackMsg.set(
            'Consumo de minibar cargado a la cuenta de la reserva.',
          );
          this.consumptionQty = 1;
          this.refreshAll();
          if (this.selectedSupplyRoomId()) {
            this.loadRoomSupplies(this.selectedSupplyRoomId());
          }
        },
        error: (err: { error?: { message?: string } }) =>
          this.errorMsg.set(
            err?.error?.message || 'No fue posible registrar el consumo.',
          ),
      });
  }

  setRoomStatus(roomId: string, status: RoomStatus): void {
    this.clearMessages();
    this.api.updateRoomStatus(roomId, status).subscribe({
      next: (updated) => {
        this.feedbackMsg.set(
          `Habitación #${updated.number} actualizada a ${updated.status}.`,
        );
        this.refreshAll();
        this.loadCalendar();
      },
      error: (err: { error?: { message?: string } }) =>
        this.errorMsg.set(
          err?.error?.message || 'Error al actualizar estado operativo.',
        ),
    });
  }

  private clearMessages(): void {
    this.feedbackMsg.set(null);
    this.errorMsg.set(null);
  }
}
