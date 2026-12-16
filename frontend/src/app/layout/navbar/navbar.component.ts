import { CommonModule } from '@angular/common';
import {
  Component,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SunMarkComponent } from '../../shared/components/sun-mark.component';

const DAY_START = 6.8;
const DAY_END = 20.6;

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, SunMarkComponent],
  template: `
    <header class="fixed inset-x-0 top-0 z-50">
      <div
        class="mx-3 mt-3 flex max-w-[1360px] items-center justify-between gap-4 rounded-full px-4 py-2.5 transition-[background-color,box-shadow] duration-500 md:mx-6 md:px-5 xl:mx-auto"
        [class.bg-(--lime)]="scrolled()"
        [class.shadow-[0_1px_0_rgba(19,33,61,0.08),0_10px_30px_-18px_rgba(19,33,61,0.35)]]="scrolled()"
        [class.bg-transparent]="!scrolled()"
      >
        <a routerLink="/" class="group flex items-center gap-2.5">
          <app-sun-mark
            svgClass="h-8 w-8 text-(--azul) transition-transform duration-700 ease-(--ease-out) group-hover:-translate-y-0.5 group-hover:-rotate-8"
          />
          <span class="font-display text-[19px] leading-none tracking-[-0.01em] text-(--ink)">
            Hotel Bahía
          </span>
        </a>

        <nav
          aria-label="Navegación principal"
          class="hidden items-center gap-7 text-[14px] text-(--ink-soft) lg:flex"
        >
          <a
            routerLink="/"
            routerLinkActive="text-(--ink) font-medium"
            [routerLinkActiveOptions]="{ exact: true }"
            class="at-link transition-colors duration-300 hover:text-(--ink)"
          >
            Inicio
          </a>
          <a
            routerLink="/habitaciones"
            routerLinkActive="text-(--ink) font-medium"
            class="at-link transition-colors duration-300 hover:text-(--ink)"
          >
            Habitaciones
          </a>

          @if (auth.isAuthenticated()) {
            <a
              routerLink="/mis-reservas"
              routerLinkActive="text-(--ink) font-medium"
              class="at-link transition-colors duration-300 hover:text-(--ink)"
            >
              Mis Reservas
            </a>
          }

          @if (auth.hasAnyRole(['RECEPCIONISTA', 'ADMINISTRADOR'])) {
            <a
              routerLink="/recepcion"
              routerLinkActive="text-(--ink) font-medium"
              class="at-link transition-colors duration-300 hover:text-(--ink)"
            >
              Recepción
            </a>
          }

          @if (auth.hasAnyRole(['ADMINISTRADOR'])) {
            <a
              routerLink="/admin"
              routerLinkActive="text-(--ink) font-medium"
              class="at-link transition-colors duration-300 hover:text-(--ink)"
            >
              Administración
            </a>
          }
        </nav>

        <div class="flex items-center gap-2 md:gap-3">
          <div
            class="hidden items-center gap-2.5 rounded-full border border-(--ink)/12 py-1.5 pr-3.5 pl-2 sm:flex"
            [attr.aria-label]="'Hora solar de la página: ' + formattedHour()"
          >
            <svg viewBox="0 0 36 20" class="h-5 w-9" aria-hidden="true">
              <path
                d="M3 18 A15 15 0 0 1 33 18"
                fill="none"
                stroke="var(--ink)"
                stroke-opacity="0.25"
                stroke-dasharray="2 2.5"
              />
              <line
                x1="1"
                y1="18"
                x2="35"
                y2="18"
                stroke="var(--azul)"
                stroke-width="1.4"
              />
              <circle
                [attr.cx]="sunCx()"
                [attr.cy]="sunCy()"
                r="3.4"
                [attr.fill]="hour() > 18.5 ? 'var(--coral)' : 'var(--sun)'"
              />
            </svg>
            <span class="font-mono text-[12px] tabular-nums">{{
              formattedHour()
            }}</span>
            <span class="hidden text-[12px] text-(--ink-soft) md:inline">{{
              partOfDay()
            }}</span>
          </div>

          @if (auth.user(); as currentUser) {
            <div class="hidden items-center gap-2 sm:flex">
              <span
                class="rounded-full border border-(--ink)/12 bg-(--lime)/80 px-3 py-1.5 font-mono text-[11px] text-(--ink)"
                [title]="currentUser.email"
              >
                {{ currentUser.role }}
              </span>
              <button
                type="button"
                (click)="auth.logout()"
                class="rounded-full border border-(--ink)/20 px-3.5 py-2 text-[13px] font-medium text-(--ink) transition-colors duration-300 hover:bg-(--linen)"
              >
                Salir
              </button>
            </div>
          } @else {
            <a
              routerLink="/login"
              class="hidden rounded-full border border-(--ink)/20 px-4 py-2 text-[13.5px] font-medium text-(--ink) transition-colors duration-300 hover:bg-(--linen) sm:inline-flex"
            >
              Ingresar
            </a>
          }

          <a
            routerLink="/habitaciones"
            class="group relative overflow-hidden rounded-full bg-(--azul) px-4 py-2 text-[14px] font-medium text-(--lime)"
          >
            <span
              class="absolute inset-0 translate-y-full rounded-full bg-(--ink) transition-transform duration-500 ease-(--ease-out) group-hover:translate-y-0"
            ></span>
            <span class="relative">Reservar</span>
          </a>

          <button
            type="button"
            (click)="mobileOpen.set(!mobileOpen())"
            class="grid h-9 w-9 place-items-center rounded-full border border-(--ink)/15 lg:hidden"
            aria-label="Abrir menú"
            [attr.aria-expanded]="mobileOpen()"
          >
            <svg viewBox="0 0 20 20" class="h-4 w-4" aria-hidden="true">
              <path
                d="M3 6h14M3 10h14M3 14h14"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </div>
      </div>

      @if (mobileOpen()) {
        <div
          class="at-paper mx-3 mt-2 rounded-[20px] border border-(--ink)/12 p-4 shadow-lg lg:hidden"
        >
          <nav class="flex flex-col gap-3 text-[15px]">
            <a
              routerLink="/"
              (click)="mobileOpen.set(false)"
              class="py-1 font-medium text-(--ink)"
            >
              Inicio
            </a>
            <a
              routerLink="/habitaciones"
              (click)="mobileOpen.set(false)"
              class="py-1 text-(--ink-soft)"
            >
              Habitaciones
            </a>
            @if (auth.isAuthenticated()) {
              <a
                routerLink="/mis-reservas"
                (click)="mobileOpen.set(false)"
                class="py-1 text-(--ink-soft)"
              >
                Mis Reservas
              </a>
            }
            @if (auth.hasAnyRole(['RECEPCIONISTA', 'ADMINISTRADOR'])) {
              <a
                routerLink="/recepcion"
                (click)="mobileOpen.set(false)"
                class="py-1 text-(--ink-soft)"
              >
                Recepción
              </a>
            }
            @if (auth.hasAnyRole(['ADMINISTRADOR'])) {
              <a
                routerLink="/admin"
                (click)="mobileOpen.set(false)"
                class="py-1 text-(--ink-soft)"
              >
                Administración
              </a>
            }
            <div class="border-t border-(--ink)/12 pt-3">
              @if (auth.user(); as currentUser) {
                <div class="flex items-center justify-between">
                  <span class="font-mono text-[12px] text-(--ink-soft)">
                    {{ currentUser.fullName }} ({{ currentUser.role }})
                  </span>
                  <button
                    type="button"
                    (click)="auth.logout(); mobileOpen.set(false)"
                    class="rounded-full border border-(--ink)/20 px-3 py-1 text-[13px]"
                  >
                    Salir
                  </button>
                </div>
              } @else {
                <a
                  routerLink="/login"
                  (click)="mobileOpen.set(false)"
                  class="inline-block rounded-full border border-(--ink)/20 px-4 py-1.5 text-[14px]"
                >
                  Ingresar / Registrarse
                </a>
              }
            </div>
          </nav>
        </div>
      }
    </header>
  `,
})
export class NavbarComponent {
  readonly auth = inject(AuthService);

  readonly scrolled = signal(false);
  readonly hour = signal(DAY_START);
  readonly mobileOpen = signal(false);

  readonly formattedHour = computed(() => {
    const total = Math.round(this.hour() * 60);
    const h = Math.floor(total / 60) % 24;
    const m = total % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  });

  readonly partOfDay = computed(() => {
    const h = this.hour();
    if (h < 10) return 'Mañana';
    if (h < 14) return 'Mediodía';
    if (h < 18) return 'Tarde';
    if (h < 19.9) return 'Hora dorada';
    return 'Ocaso';
  });

  readonly sunCx = computed(() => {
    const t = (this.hour() - DAY_START) / (DAY_END - DAY_START);
    const angle = Math.PI * (1 - t);
    return 18 + 15 * Math.cos(angle);
  });

  readonly sunCy = computed(() => {
    const t = (this.hour() - DAY_START) / (DAY_END - DAY_START);
    const angle = Math.PI * (1 - t);
    return 18 - 15 * Math.sin(angle);
  });

  @HostListener('window:scroll')
  onWindowScroll(): void {
    const y = window.scrollY;
    this.scrolled.set(y > 40);

    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
    const rawHour = DAY_START + (DAY_END - DAY_START) * progress;
    const rounded = Math.round(rawHour * 12) / 12;
    if (rounded !== this.hour()) {
      this.hour.set(rounded);
    }

    // Walk document sky subtly from dawn #f4f0e6 to warm apricot #f1d2c4
    const sky =
      progress < 0.25
        ? '#f4f0e6'
        : progress < 0.55
          ? '#f8f2e1'
          : progress < 0.8
            ? '#f8ead4'
            : '#f5dcc8';
    document.body.style.setProperty('--day-sky', sky);
  }
}
