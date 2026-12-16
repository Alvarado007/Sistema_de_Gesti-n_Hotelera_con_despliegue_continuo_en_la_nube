import { CommonModule } from '@angular/common';
import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { panelPopover } from '../../shared/animations/route-animations';
import { MagneticDirective } from '../../shared/directives/magnetic.directive';

function addDaysIso(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

@Component({
  selector: 'app-booking-bar',
  standalone: true,
  imports: [CommonModule, FormsModule, MagneticDirective],
  animations: [panelPopover],
  template: `
    <div
      class="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-[680px] transition-all duration-700 ease-(--ease-out) md:bottom-6"
      [class.translate-y-36]="!shown()"
      [class.opacity-0]="!shown()"
      [class.pointer-events-none]="!shown()"
    >
      @if (panel() !== null) {
        <div
          @panelPopover
          role="dialog"
          [attr.aria-label]="
            panel() === 'dates' ? 'Elige tus fechas' : 'Número de huéspedes'
          "
          class="at-paper absolute bottom-full mb-3 w-full overflow-hidden rounded-[22px] p-5 shadow-[0_30px_60px_-30px_rgba(13,28,59,0.55),0_0_0_1px_rgba(19,33,61,0.08)] md:w-[380px]"
          [class.right-0]="panel() === 'guests'"
          [class.left-0]="panel() === 'dates'"
        >
          @if (panel() === 'dates') {
            <div>
              <p class="font-display text-[20px] text-(--ink)">
                Fechas de estadía
              </p>
              <div class="mt-4 grid gap-3 sm:grid-cols-2">
                <label class="block">
                  <span class="block font-mono text-[11px] text-(--ink-soft)"
                    >Check-in</span
                  >
                  <input
                    type="date"
                    class="at-input mt-1"
                    [min]="minCheckIn"
                    [(ngModel)]="checkIn"
                  />
                </label>
                <label class="block">
                  <span class="block font-mono text-[11px] text-(--ink-soft)"
                    >Check-out</span
                  >
                  <input
                    type="date"
                    class="at-input mt-1"
                    [min]="checkIn"
                    [(ngModel)]="checkOut"
                  />
                </label>
              </div>
              <p
                class="mt-4 flex justify-between border-t border-(--ink)/10 pt-3 text-[13px] text-(--ink-soft)"
              >
                <span>{{ nightsCount() }} noche(s) frente al mar</span>
                <button
                  type="button"
                  (click)="panel.set('guests')"
                  class="font-medium text-(--azul)"
                >
                  Elegir huéspedes →
                </button>
              </p>
            </div>
          } @else {
            <div>
              <p class="font-display text-[20px] text-(--ink)">
                ¿Quiénes viajan?
              </p>
              <div class="mt-4 flex items-center justify-between">
                <div>
                  <p class="text-[15px] font-medium">Huéspedes</p>
                  <p class="text-[13px] text-(--ink-soft)">
                    Suites de hasta 4 personas
                  </p>
                </div>
                <div class="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Menos huéspedes"
                    [disabled]="guests() <= 1"
                    (click)="changeGuests(-1)"
                    class="grid h-10 w-10 place-items-center rounded-full border border-(--ink)/20 transition-colors hover:bg-(--linen) disabled:opacity-30"
                  >
                    −
                  </button>
                  <span
                    class="w-7 text-center font-display text-[26px] leading-8 tabular-nums"
                  >
                    {{ guests() }}
                  </span>
                  <button
                    type="button"
                    aria-label="Más huéspedes"
                    [disabled]="guests() >= 4"
                    (click)="changeGuests(1)"
                    class="grid h-10 w-10 place-items-center rounded-full border border-(--ink)/20 transition-colors hover:bg-(--linen) disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
              </div>
              <div class="mt-4 flex gap-1.5" aria-hidden="true">
                @for (seat of [1, 2, 3, 4]; track seat) {
                  <span
                    class="h-1.5 flex-1 rounded-full bg-(--azul) transition-all duration-300"
                    [style.opacity]="seat <= guests() ? 1 : 0.14"
                  ></span>
                }
              </div>
            </div>
          }
        </div>
      }

      <div
        class="flex items-center rounded-full bg-(--lime) p-1.5 shadow-[0_24px_50px_-24px_rgba(13,28,59,0.6),0_0_0_1px_rgba(19,33,61,0.08)]"
      >
        <button
          type="button"
          (click)="togglePanel('dates')"
          [attr.aria-expanded]="panel() === 'dates'"
          class="flex min-w-0 flex-1 items-center gap-3 rounded-full px-4 py-2 text-left transition-colors duration-300 md:px-5"
          [class.bg-(--linen)]="panel() === 'dates'"
        >
          <span class="min-w-0">
            <span class="block text-[11.5px] text-(--ink-soft)">Llegada</span>
            <span class="block truncate font-mono text-[13.5px] font-medium">
              {{ checkIn }}
            </span>
          </span>
          <svg
            viewBox="0 0 28 10"
            class="h-2.5 w-7 shrink-0 text-(--azul)"
            aria-hidden="true"
          >
            <path
              d="M1 5c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3M22 1.5 26 5l-4 3.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span class="min-w-0">
            <span class="block text-[11.5px] text-(--ink-soft)">Salida</span>
            <span class="block truncate font-mono text-[13.5px] font-medium">
              {{ checkOut }}
            </span>
          </span>
        </button>

        <span class="mx-1 h-8 w-px bg-(--ink)/10" aria-hidden="true"></span>

        <button
          type="button"
          (click)="togglePanel('guests')"
          [attr.aria-expanded]="panel() === 'guests'"
          class="hidden rounded-full px-4 py-2 text-left transition-colors duration-300 sm:block"
          [class.bg-(--linen)]="panel() === 'guests'"
        >
          <span class="block text-[11.5px] text-(--ink-soft)">Huéspedes</span>
          <span class="block text-[14.5px] font-medium">
            {{ guests() }} {{ guests() === 1 ? 'huésped' : 'huéspedes' }}
          </span>
        </button>

        <button
          type="button"
          appMagnetic
          [magneticStrength]="0.25"
          (click)="searchAvailability()"
          class="group relative ml-1 flex h-12 shrink-0 items-center gap-2 overflow-hidden rounded-full bg-(--sun) px-5 text-[14.5px] font-semibold text-(--ink) md:px-6"
        >
          <span
            class="absolute inset-0 origin-bottom scale-y-0 rounded-full bg-(--azul) transition-transform duration-500 ease-(--ease-out) group-hover:scale-y-100"
          ></span>
          <span
            class="relative transition-colors duration-300 group-hover:text-(--lime)"
          >
            <span class="hidden md:inline">Ver disponibilidad</span>
            <span class="md:hidden">Buscar</span>
          </span>
        </button>
      </div>
    </div>
  `,
})
export class BookingBarComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);

  readonly minCheckIn = addDaysIso(0);
  checkIn = addDaysIso(3);
  checkOut = addDaysIso(6);

  readonly guests = signal(2);
  readonly panel = signal<'dates' | 'guests' | null>(null);
  readonly footerVisible = signal(false);
  readonly tucked = signal(false);

  private lastScrollY = 0;
  private observer?: IntersectionObserver;

  readonly shown = () =>
    !this.footerVisible() && (!this.tucked() || this.panel() !== null);

  ngOnInit(): void {
    const footer = document.getElementById('at-footer');
    if (footer && typeof IntersectionObserver !== 'undefined') {
      this.observer = new IntersectionObserver(
        ([entry]) => this.footerVisible.set(entry.isIntersecting),
        { rootMargin: '0px 0px -20% 0px' },
      );
      this.observer.observe(footer);
    }
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  @HostListener('window:scroll')
  onScroll(): void {
    const y = window.scrollY;
    const delta = y - this.lastScrollY;
    this.lastScrollY = y;
    if (y < 400) {
      this.tucked.set(false);
    } else if (Math.abs(delta) > 4) {
      this.tucked.set(delta > 0);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.panel.set(null);
  }

  togglePanel(target: 'dates' | 'guests'): void {
    this.panel.set(this.panel() === target ? null : target);
  }

  changeGuests(delta: number): void {
    this.guests.update((v) => Math.min(4, Math.max(1, v + delta)));
  }

  nightsCount(): number {
    const start = Date.parse(this.checkIn);
    const end = Date.parse(this.checkOut);
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 1;
    return Math.round((end - start) / (1000 * 60 * 60 * 24));
  }

  searchAvailability(): void {
    this.panel.set(null);
    void this.router.navigate(['/habitaciones'], {
      queryParams: {
        checkIn: this.checkIn,
        checkOut: this.checkOut,
        guests: this.guests(),
      },
    });
  }
}
