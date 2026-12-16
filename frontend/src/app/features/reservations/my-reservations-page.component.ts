import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReservationRecord } from '../../core/models/hotel.models';
import { ApiService } from '../../core/services/api.service';
import { fadeSlideUp } from '../../shared/animations/route-animations';
import { RiseLinesComponent } from '../../shared/components/rise-lines.component';

@Component({
  selector: 'app-my-reservations-page',
  standalone: true,
  imports: [CommonModule, RouterLink, RiseLinesComponent],
  animations: [fadeSlideUp],
  template: `
    <section class="px-5 pt-28 pb-24 md:px-10 md:pt-32">
      <div class="mx-auto max-w-[1180px]">
        <div
          class="flex flex-col justify-between gap-4 border-b border-(--ink)/12 pb-8 md:flex-row md:items-end"
        >
          <div>
            <p class="font-mono text-[12px] text-(--azul)">
              HISTORIAL DEL HUÉSPED · RF-03
            </p>
            <h1
              class="font-display mt-2 text-[clamp(2.3rem,4.5vw,3.8rem)] leading-[0.98] tracking-[-0.03em]"
            >
              <app-rise-lines
                [lines]="['Mis reservas', 'en Hotel Bahía.']"
                [accentIndices]="[1]"
              />
            </h1>
          </div>
          <a
            routerLink="/habitaciones"
            class="rounded-full bg-(--sun) px-5 py-2.5 text-[14px] font-semibold text-(--ink)"
          >
            + Nueva reserva
          </a>
        </div>

        <div
          class="mt-6 rounded-[14px] border border-(--ink)/12 bg-(--lime) px-4 py-3 text-[13.5px] text-(--ink-soft)"
        >
          <strong class="text-(--ink)">Política de cancelación:</strong> las
          cancelaciones realizadas con al menos <strong>48 horas</strong> de
          anticipación al check-in son gratuitas. Con menos de 48 horas aplica
          cargo equivalente a 1 noche base.
        </div>

        @if (feedbackMsg()) {
          <div
            @fadeSlideUp
            class="mt-5 rounded-[14px] border border-(--azul)/30 bg-(--azul)/10 px-4 py-3 text-[14px]"
          >
            {{ feedbackMsg() }}
          </div>
        }

        @if (loading()) {
          <div class="at-card mt-8 p-8 text-center text-(--ink-soft)">
            Cargando tus reservas...
          </div>
        } @else if (reservations().length === 0) {
          <div class="at-card mt-8 p-10 text-center">
            <p class="font-display text-[24px]">
              Aún no tienes reservas registradas.
            </p>
            <a
              routerLink="/habitaciones"
              class="mt-4 inline-block rounded-full bg-(--azul) px-5 py-2.5 text-[14px] text-(--lime)"
            >
              Explorar habitaciones
            </a>
          </div>
        } @else {
          <div class="mt-8 space-y-5">
            @for (res of reservations(); track res.id) {
              <article @fadeSlideUp class="at-card p-6">
                <div
                  class="flex flex-wrap items-start justify-between gap-4 border-b border-(--ink)/10 pb-4"
                >
                  <div>
                    <div class="flex items-center gap-3">
                      <span class="font-mono text-[13px] font-medium text-(--azul)">
                        {{ res.code }}
                      </span>
                      <span
                        class="rounded-full border border-(--ink)/15 bg-(--lime) px-3 py-0.5 font-mono text-[11px]"
                      >
                        {{ res.status }}
                      </span>
                    </div>
                    <h2 class="font-display mt-1 text-[24px]">
                      {{ res.room.roomType.name }} · Habitación #{{
                        res.room.number
                      }}
                    </h2>
                  </div>
                  <div class="text-right">
                    <p class="font-mono text-[18px] font-semibold text-(--ink)">
                      \${{ res.totalAmount | number: '1.0-0' }} COP
                    </p>
                    <p class="text-[12px] text-(--ink-soft)">
                      {{ res.nights }} noche(s) · {{ res.guestsCount }} huésped(es)
                    </p>
                  </div>
                </div>

                <div
                  class="mt-4 grid gap-4 text-[14px] sm:grid-cols-3"
                >
                  <div>
                    <span class="block font-mono text-[11px] text-(--ink-soft)"
                      >FECHAS</span
                    >
                    <span class="font-mono">
                      {{ res.checkInDate.slice(0, 10) }} →
                      {{ res.checkOutDate.slice(0, 10) }}
                    </span>
                  </div>
                  <div>
                    <span class="block font-mono text-[11px] text-(--ink-soft)"
                      >DESGLOSE</span
                    >
                    <span>
                      Base \${{ res.baseAmount | number: '1.0-0' }}
                      @if (+res.highSeasonSurcharge > 0) {
                        · Temp. alta +\${{
                          res.highSeasonSurcharge | number: '1.0-0'
                        }}
                      }
                      @if (+res.minibarTotal > 0) {
                        · Minibar +\${{ res.minibarTotal | number: '1.0-0' }}
                      }
                    </span>
                  </div>
                  <div class="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      (click)="downloadPdf(res)"
                      class="rounded-full border border-(--ink)/20 px-4 py-2 text-[13px] transition-colors hover:bg-(--linen)"
                    >
                      Cuenta PDF
                    </button>
                    @if (
                      res.status === 'PENDIENTE' || res.status === 'CONFIRMADA'
                    ) {
                      <button
                        type="button"
                        (click)="cancelBooking(res)"
                        class="rounded-full border border-(--coral)/50 px-4 py-2 text-[13px] font-medium text-(--coral) transition-colors hover:bg-(--coral) hover:text-(--lime)"
                      >
                        Cancelar reserva
                      </button>
                    }
                  </div>
                </div>

                @if (res.status === 'CANCELADA') {
                  <p class="mt-3 font-mono text-[12px] text-(--ink-soft)">
                    Cancelada · Cargo aplicado: \${{
                      res.cancellationFee | number: '1.0-0'
                    }}
                    COP
                  </p>
                }
              </article>
            }
          </div>
        }
      </div>
    </section>
  `,
})
export class MyReservationsPageComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly loading = signal(true);
  readonly reservations = signal<ReservationRecord[]>([]);
  readonly feedbackMsg = signal<string | null>(null);

  ngOnInit(): void {
    this.loadReservations();
  }

  loadReservations(): void {
    this.loading.set(true);
    this.api.getMyReservations().subscribe({
      next: (list) => {
        this.reservations.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  cancelBooking(res: ReservationRecord): void {
    const confirmed = window.confirm(
      `¿Confirmas cancelar la reserva ${res.code}?\n\nRecuerda: sin cargo hasta 48h antes del check-in (${res.checkInDate.slice(0, 10)}); con menos de 48h aplica cargo de 1 noche base.`,
    );
    if (!confirmed) return;

    this.api.cancelReservation(res.id, 'Cancelada por el huésped').subscribe({
      next: (result) => {
        this.feedbackMsg.set(
          result.cancellationPolicy.freeCancellation
            ? `Reserva ${res.code} cancelada sin cargo (política >= 48h).`
            : `Reserva ${res.code} cancelada con cargo por cancelación tardía: $${result.cancellationPolicy.cancellationFee.toLocaleString('es-CO')} COP.`,
        );
        this.loadReservations();
      },
      error: (err: { error?: { message?: string } }) => {
        this.feedbackMsg.set(
          err?.error?.message || 'No fue posible cancelar la reserva.',
        );
      },
    });
  }

  downloadPdf(res: ReservationRecord): void {
    this.api.downloadInvoicePdf(res.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
    });
  }
}
