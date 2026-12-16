import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  CatalogRoomType,
  QuoteResponse,
  ReservationRecord,
  RoomSummary,
} from '../../core/models/hotel.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { fadeSlideUp } from '../../shared/animations/route-animations';
import { RiseLinesComponent } from '../../shared/components/rise-lines.component';
import { SunMarkComponent } from '../../shared/components/sun-mark.component';

function defaultDate(daysAhead: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

@Component({
  selector: 'app-rooms-catalog-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RiseLinesComponent,
    SunMarkComponent,
  ],
  animations: [fadeSlideUp],
  template: `
    <section class="px-5 pt-28 pb-24 md:px-10 md:pt-32">
      <div class="mx-auto max-w-[1360px]">
        <div
          class="flex flex-col justify-between gap-6 border-b border-(--ink)/12 pb-8 md:flex-row md:items-end"
        >
          <div>
            <p class="font-mono text-[12px] tracking-wider text-(--azul)">
              CATÁLOGO EN VIVO · RF-01
            </p>
            <h1
              class="font-display mt-2 text-[clamp(2.4rem,4.6vw,4.2rem)] leading-[0.98] tracking-[-0.03em]"
            >
              <app-rise-lines
                [lines]="['Elige tu refugio', 'frente a la bahía.']"
                [accentIndices]="[1]"
              />
            </h1>
          </div>
          <p class="max-w-[38ch] text-[15px] leading-[1.6] text-(--ink-soft)">
            Consulta disponibilidad real por fechas, huéspedes, categoría y
            tarifa. Las habitaciones en mantenimiento nunca se muestran como
            reservables.
          </p>
        </div>

        <!-- Filters bar -->
        <form
          (ngSubmit)="loadCatalog()"
          class="at-card mt-8 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
        >
          <label class="block">
            <span class="block font-mono text-[11px] text-(--ink-soft)"
              >Check-in</span
            >
            <input
              type="date"
              name="checkIn"
              [(ngModel)]="checkIn"
              [min]="minDate"
              class="at-input mt-1"
            />
          </label>
          <label class="block">
            <span class="block font-mono text-[11px] text-(--ink-soft)"
              >Check-out</span
            >
            <input
              type="date"
              name="checkOut"
              [(ngModel)]="checkOut"
              [min]="checkIn"
              class="at-input mt-1"
            />
          </label>
          <label class="block">
            <span class="block font-mono text-[11px] text-(--ink-soft)"
              >Huéspedes</span
            >
            <select name="guests" [(ngModel)]="guests" class="at-input mt-1">
              <option [ngValue]="1">1 huésped</option>
              <option [ngValue]="2">2 huéspedes</option>
              <option [ngValue]="3">3 huéspedes</option>
              <option [ngValue]="4">4 huéspedes</option>
            </select>
          </label>
          <label class="block">
            <span class="block font-mono text-[11px] text-(--ink-soft)"
              >Categoría</span
            >
            <select
              name="roomTypeSlug"
              [(ngModel)]="roomTypeSlug"
              class="at-input mt-1"
            >
              <option value="">Todas</option>
              <option value="mare-estandar">Maré Estándar</option>
              <option value="nortada-terraza">Nortada Terraza</option>
              <option value="farol-suite">Farol Suite</option>
            </select>
          </label>
          <label class="block">
            <span class="block font-mono text-[11px] text-(--ink-soft)"
              >Precio máx (COP)</span
            >
            <input
              type="number"
              name="maxPrice"
              [(ngModel)]="maxPrice"
              placeholder="Ej. 460000"
              class="at-input mt-1"
            />
          </label>
          <button
            type="submit"
            class="h-[44px] rounded-full bg-(--azul) px-5 text-[14px] font-medium text-(--lime) transition-colors hover:bg-(--ink)"
          >
            Filtrar catálogo
          </button>
        </form>

        @if (errorMsg()) {
          <div
            class="mt-6 rounded-[14px] border border-(--coral)/40 bg-(--coral)/10 px-4 py-3 text-[14px] text-(--ink)"
          >
            {{ errorMsg() }}
          </div>
        }

        @if (bookingConfirmation(); as confirmed) {
          <div
            @fadeSlideUp
            class="at-card mt-8 border-(--azul)/40 p-6 md:p-8"
          >
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p class="font-mono text-[12px] text-(--azul)">
                  RESERVA CONFIRMADA
                </p>
                <h2 class="font-display mt-1 text-[28px]">
                  Código {{ confirmed.code }}
                </h2>
                <p class="mt-1 text-[15px] text-(--ink-soft)">
                  Habitación #{{ confirmed.room.number }} ({{
                    confirmed.room.roomType.name
                  }}) · {{ confirmed.nights }} noche(s) · Total
                  <strong class="font-mono text-(--ink)">
                    \${{ confirmed.totalAmount | number: '1.0-0' }} COP
                  </strong>
                </p>
              </div>
              <a
                routerLink="/mis-reservas"
                class="rounded-full bg-(--sun) px-5 py-2.5 text-[14px] font-semibold text-(--ink)"
              >
                Ver en Mis Reservas →
              </a>
            </div>
          </div>
        }

        <div class="mt-10 grid gap-8 lg:grid-cols-12">
          <!-- Room types list -->
          <div
            class="space-y-8"
            [class.lg:col-span-8]="selectedRoom() !== null"
            [class.lg:col-span-12]="selectedRoom() === null"
          >
            @if (loading()) {
              <div class="at-card p-10 text-center text-(--ink-soft)">
                Consultando disponibilidad en tiempo real...
              </div>
            } @else if (roomTypes().length === 0) {
              <div class="at-card p-10 text-center">
                <p class="font-display text-[24px]">
                  No hay categorías que coincidan con esos filtros.
                </p>
                <p class="mt-2 text-[14px] text-(--ink-soft)">
                  Prueba ampliando el presupuesto o cambiando el número de
                  huéspedes.
                </p>
              </div>
            } @else {
              @for (rt of roomTypes(); track rt.id) {
                <article
                  @fadeSlideUp
                  class="at-paper grid overflow-hidden rounded-[20px] border border-(--ink)/12 shadow-[0_24px_48px_-32px_rgba(13,28,59,0.45)] md:grid-cols-[300px_1fr]"
                >
                  <div class="relative min-h-[240px] bg-(--linen)">
                    <img
                      [src]="rt.imageUrls[0] || '/images/hero.webp'"
                      [alt]="rt.name"
                      class="h-full w-full object-cover"
                    />
                    <span
                      class="at-stamp absolute top-3 right-3 block h-[72px] w-[62px] p-[5px]"
                    >
                      <span
                        class="flex h-full w-full flex-col items-center justify-between p-1 text-(--lime)"
                        [style.backgroundColor]="rt.tint"
                      >
                        <app-sun-mark svgClass="h-5 w-5 text-(--lime)" />
                        <span class="font-mono text-[9px]">
                          \${{ rt.basePrice / 1000 | number: '1.0-0' }}k
                        </span>
                      </span>
                    </span>
                  </div>

                  <div class="flex flex-col justify-between p-6">
                    <div>
                      <div class="flex flex-wrap items-baseline justify-between gap-3">
                        <h2 class="font-display text-[28px] leading-tight">
                          {{ rt.name }}
                        </h2>
                        <span class="font-mono text-[15px] font-medium text-(--azul)">
                          \${{ rt.basePrice | number: '1.0-0' }} COP / noche
                        </span>
                      </div>

                      <p class="mt-1 font-mono text-[12px] text-(--ink-soft)">
                        {{ rt.sizeSqm }} m² · Hasta {{ rt.capacity }} huéspedes ·
                        {{ rt.viewDescription || 'Vista costera' }}
                      </p>

                      <p class="mt-3 text-[15px] leading-[1.6] text-(--ink-soft)">
                        {{ rt.description }}
                      </p>

                      <div class="mt-4 flex flex-wrap gap-2">
                        @for (amenity of rt.amenities; track amenity) {
                          <span
                            class="rounded-full border border-(--ink)/12 bg-(--lime) px-3 py-1 text-[12px] text-(--ink)"
                          >
                            {{ amenity }}
                          </span>
                        }
                      </div>
                    </div>

                    <div
                      class="mt-6 border-t border-(--ink)/12 pt-4"
                    >
                      @if (rt.availableRoomsCount === 0) {
                        <p class="font-mono text-[13px] text-(--coral)">
                          Sin habitaciones libres para las fechas seleccionadas.
                        </p>
                      } @else {
                        <p class="font-mono text-[12px] text-(--ink-soft)">
                          {{ rt.availableRoomsCount }} habitación(es)
                          disponible(s) — selecciona un número para cotizar:
                        </p>
                        <div class="mt-2.5 flex flex-wrap gap-2">
                          @for (room of rt.availableRooms; track room.id) {
                            <button
                              type="button"
                              (click)="selectRoomForBooking(rt, room)"
                              class="rounded-full border px-3.5 py-1.5 font-mono text-[12.5px] transition-colors"
                              [class.bg-(--azul)]="selectedRoom()?.room?.id === room.id"
                              [class.text-(--lime)]="selectedRoom()?.room?.id === room.id"
                              [class.border-(--azul)]="selectedRoom()?.room?.id === room.id"
                              [class.border-(--ink)/20]="selectedRoom()?.room?.id !== room.id"
                              [class.hover:bg-(--linen)]="selectedRoom()?.room?.id !== room.id"
                            >
                              Hab. #{{ room.number }}
                            </button>
                          }
                        </div>
                      }
                    </div>
                  </div>
                </article>
              }
            }
          </div>

          <!-- Booking quote & confirmation drawer -->
          @if (selectedRoom(); as sel) {
            <aside @fadeSlideUp class="lg:col-span-4">
              <div class="at-card sticky top-24 p-6">
                <div class="flex items-start justify-between">
                  <div>
                    <p class="font-mono text-[11px] text-(--azul)">
                      RESUMEN DE RESERVA · RF-03
                    </p>
                    <h3 class="font-display mt-1 text-[24px]">
                      {{ sel.roomType.name }} · #{{ sel.room.number }}
                    </h3>
                  </div>
                  <button
                    type="button"
                    (click)="selectedRoom.set(null); quote.set(null)"
                    class="rounded-full border border-(--ink)/15 px-2.5 py-1 text-[12px]"
                  >
                    ✕
                  </button>
                </div>

                @if (quoteLoading()) {
                  <p class="mt-5 text-[14px] text-(--ink-soft)">
                    Calculando tarifa y recargos de temporada alta...
                  </p>
                } @else if (quote(); as q) {
                  <dl class="mt-5 space-y-2.5 border-t border-(--ink)/12 pt-4 text-[14px]">
                    <div class="flex justify-between">
                      <dt class="text-(--ink-soft)">Estadía</dt>
                      <dd class="font-mono">
                        {{ q.checkIn }} → {{ q.checkOut }} ({{ q.nights }} noches)
                      </dd>
                    </div>
                    <div class="flex justify-between">
                      <dt class="text-(--ink-soft)">
                        Tarifa base ({{ q.nights }} x \${{
                          q.nightlyRate | number: '1.0-0'
                        }})
                      </dt>
                      <dd class="font-mono">
                        \${{ q.baseAmount | number: '1.0-0' }} COP
                      </dd>
                    </div>
                    @if (q.highSeasonSurcharge > 0) {
                      <div class="flex justify-between text-(--coral)">
                        <dt>
                          Temporada alta ({{ q.highSeasonNights }} noches, +{{
                            q.highSeasonSurchargeRate * 100
                          }}%)
                        </dt>
                        <dd class="font-mono">
                          +\${{ q.highSeasonSurcharge | number: '1.0-0' }} COP
                        </dd>
                      </div>
                    }
                    <div
                      class="flex justify-between border-t border-(--ink)/15 pt-3 text-[16px] font-semibold"
                    >
                      <dt>Total estimado</dt>
                      <dd class="font-mono text-(--azul)">
                        \${{ q.totalAmount | number: '1.0-0' }} COP
                      </dd>
                    </div>
                  </dl>

                  <label class="mt-4 block">
                    <span class="block font-mono text-[11px] text-(--ink-soft)">
                      Solicitudes especiales (opcional)
                    </span>
                    <textarea
                      rows="2"
                      [(ngModel)]="specialRequests"
                      placeholder="Ej. Cama extra, llegada tarde, vista alta..."
                      class="at-input mt-1"
                    ></textarea>
                  </label>

                  <p class="mt-3 text-[12px] text-(--ink-soft)">
                    Política de cancelación: gratuita hasta 48 horas antes del
                    check-in.
                  </p>

                  @if (bookingError()) {
                    <div
                      class="mt-3 rounded-[10px] border border-(--coral)/40 bg-(--coral)/10 px-3 py-2 text-[13px]"
                    >
                      {{ bookingError() }}
                    </div>
                  }

                  @if (auth.isAuthenticated()) {
                    <button
                      type="button"
                      [disabled]="submitting()"
                      (click)="confirmBooking()"
                      class="mt-5 w-full rounded-full bg-(--sun) px-5 py-3 text-[15px] font-semibold text-(--ink) transition-colors hover:bg-(--azul) hover:text-(--lime) disabled:opacity-50"
                    >
                      {{
                        submitting()
                          ? 'Confirmando reserva...'
                          : 'Confirmar reserva'
                      }}
                    </button>
                  } @else {
                    <button
                      type="button"
                      (click)="goToLogin()"
                      class="mt-5 w-full rounded-full bg-(--azul) px-5 py-3 text-[14.5px] font-medium text-(--lime)"
                    >
                      Inicia sesión para confirmar
                    </button>
                  }
                }
              </div>
            </aside>
          }
        </div>
      </div>
    </section>
  `,
})
export class RoomsCatalogPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  readonly minDate = defaultDate(0);
  checkIn = defaultDate(3);
  checkOut = defaultDate(6);
  guests = 2;
  roomTypeSlug = '';
  maxPrice: number | null = null;

  specialRequests = '';

  readonly loading = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly roomTypes = signal<CatalogRoomType[]>([]);

  readonly selectedRoom = signal<{
    roomType: CatalogRoomType;
    room: RoomSummary;
  } | null>(null);
  readonly quoteLoading = signal(false);
  readonly quote = signal<QuoteResponse | null>(null);
  readonly submitting = signal(false);
  readonly bookingError = signal<string | null>(null);
  readonly bookingConfirmation = signal<ReservationRecord | null>(null);

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('checkIn')) this.checkIn = qp.get('checkIn')!;
    if (qp.get('checkOut')) this.checkOut = qp.get('checkOut')!;
    if (qp.get('guests')) this.guests = Number(qp.get('guests')) || 2;
    if (qp.get('roomTypeSlug')) this.roomTypeSlug = qp.get('roomTypeSlug')!;
    this.loadCatalog();
  }

  loadCatalog(): void {
    this.loading.set(true);
    this.errorMsg.set(null);
    this.selectedRoom.set(null);
    this.quote.set(null);

    this.api
      .getCatalog({
        checkIn: this.checkIn,
        checkOut: this.checkOut,
        guests: this.guests,
        roomTypeSlug: this.roomTypeSlug || undefined,
        maxPrice: this.maxPrice ?? undefined,
      })
      .subscribe({
        next: (data) => {
          this.roomTypes.set(data);
          this.loading.set(false);
        },
        error: (err: { error?: { message?: string } }) => {
          this.errorMsg.set(
            err?.error?.message ||
              'No fue posible cargar el catálogo en este momento.',
          );
          this.loading.set(false);
        },
      });
  }

  selectRoomForBooking(roomType: CatalogRoomType, room: RoomSummary): void {
    this.selectedRoom.set({ roomType, room });
    this.bookingError.set(null);
    this.bookingConfirmation.set(null);
    this.quoteLoading.set(true);

    this.api
      .quoteReservation(room.id, this.checkIn, this.checkOut, this.guests)
      .subscribe({
        next: (q) => {
          this.quote.set(q);
          this.quoteLoading.set(false);
        },
        error: (err: { error?: { message?: string } }) => {
          this.bookingError.set(
            err?.error?.message || 'Error calculando cotización.',
          );
          this.quoteLoading.set(false);
        },
      });
  }

  confirmBooking(): void {
    const sel = this.selectedRoom();
    if (!sel) return;

    this.submitting.set(true);
    this.bookingError.set(null);

    this.api
      .createReservation({
        roomId: sel.room.id,
        checkIn: this.checkIn,
        checkOut: this.checkOut,
        guestsCount: this.guests,
        specialRequests: this.specialRequests || undefined,
      })
      .subscribe({
        next: (created) => {
          this.submitting.set(false);
          this.bookingConfirmation.set(created);
          this.selectedRoom.set(null);
          this.quote.set(null);
          this.specialRequests = '';
          this.loadCatalog();
        },
        error: (err: { error?: { message?: string } }) => {
          this.submitting.set(false);
          this.bookingError.set(
            err?.error?.message ||
              'No fue posible completar la reserva (posible conflicto de disponibilidad).',
          );
        },
      });
  }

  goToLogin(): void {
    void this.router.navigate(['/login'], {
      queryParams: {
        returnUrl: `/habitaciones?checkIn=${this.checkIn}&checkOut=${this.checkOut}&guests=${this.guests}`,
      },
    });
  }
}
