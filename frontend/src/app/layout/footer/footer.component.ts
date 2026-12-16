import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { VersionInfo } from '../../core/models/hotel.models';
import { ApiService } from '../../core/services/api.service';
import { RiseLinesComponent } from '../../shared/components/rise-lines.component';
import { MagneticDirective } from '../../shared/directives/magnetic.directive';

function buildWavePath(amplitude: number, length: number): string {
  let d = 'M0 40';
  for (let x = 0; x < 2400; x += length) {
    d += ` q${length / 4} ${-amplitude} ${length / 2} 0 t${length / 2} 0`;
  }
  return `${d} V120 H0 Z`;
}

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterLink, RiseLinesComponent, MagneticDirective],
  template: `
    <footer
      id="at-footer"
      class="relative isolate overflow-hidden rounded-t-[28px] bg-(--night) pt-24 text-(--lime) md:pt-32"
    >
      <div aria-hidden="true" class="absolute inset-0 -z-10">
        @for (star of stars; track $index) {
          <span
            class="at-twinkle absolute rounded-full bg-(--lime)"
            [style.left.%]="star.left"
            [style.top.%]="star.top"
            [style.width.px]="star.size"
            [style.height.px]="star.size"
            [style.--dur]="star.duration"
            [style.--delay]="star.delay"
          ></span>
        }
        <span
          class="absolute top-28 left-[58%] block h-16 w-16 rounded-full shadow-[inset_-14px_6px_0_0_var(--sun)] md:h-20 md:w-20"
        ></span>
      </div>

      <div
        class="mx-auto grid max-w-[1360px] grid-cols-12 items-end gap-x-6 gap-y-12 px-5 md:px-10"
      >
        <h2
          class="font-display col-span-12 text-[clamp(2.8rem,6vw,5.6rem)] leading-[0.98] tracking-[-0.03em] md:col-span-8"
        >
          <app-rise-lines [lines]="['Ven por la marea,', 'quédate por la luz.']" />
        </h2>

        <div class="col-span-12 md:col-span-4 md:justify-self-end">
          <a
            routerLink="/habitaciones"
            appMagnetic
            [magneticStrength]="0.4"
            class="group relative grid h-44 w-44 place-items-center overflow-hidden rounded-full bg-(--sun) text-(--ink) md:h-52 md:w-52"
          >
            <span
              class="absolute inset-0 origin-bottom scale-y-0 bg-(--lime) transition-transform duration-700 ease-(--ease-out) group-hover:scale-y-100"
            ></span>
            <span
              class="relative text-center text-[16px] font-semibold leading-tight transition-transform duration-500 ease-(--ease-out) group-hover:scale-110"
            >
              Reserva tu<br />habitación
            </span>
          </a>
        </div>

        <div
          class="col-span-12 mt-6 grid gap-8 border-t border-(--lime)/15 pt-10 text-[15px] sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <p class="text-(--azul-soft)">Escríbenos</p>
            <a
              href="mailto:reservas@hotelbahia.com"
              class="at-link mt-1 inline-block"
            >
              reservas&#64;hotelbahia.com
            </a>
          </div>
          <div>
            <p class="text-(--azul-soft)">Recepción 24h</p>
            <a href="tel:+573105550102" class="at-link mt-1 inline-block">
              +57 310 555 0102
            </a>
          </div>
          <div>
            <p class="text-(--azul-soft)">Encuéntranos</p>
            <p class="mt-1">
              Calle del Faro 9<br />Bahía Solano, Costa Pacífica
            </p>
          </div>
          <div class="flex flex-col items-start gap-2">
            <p class="text-(--azul-soft)">Módulos</p>
            <div class="flex flex-wrap gap-4">
              <a routerLink="/habitaciones" class="at-link">Catálogo</a>
              <a routerLink="/mis-reservas" class="at-link">Mis Reservas</a>
              <a routerLink="/login" class="at-link">Acceso</a>
            </div>
          </div>
        </div>
      </div>

      <div class="relative mt-20 px-3 md:mt-24">
        <p
          aria-hidden="true"
          class="font-display flex flex-wrap justify-center gap-x-[0.22em] text-[clamp(3.8rem,14vw,13.5rem)] leading-[0.95] tracking-[-0.04em]"
        >
          <span>Hotel</span>
          <span class="text-(--sun)">&amp;</span>
          <span>Bahía</span>
        </p>
      </div>

      <div aria-hidden="true" class="relative -mt-6 h-[120px] md:-mt-10">
        @for (wave of waves; track $index) {
          <svg
            viewBox="0 0 2400 120"
            preserveAspectRatio="none"
            class="at-drift absolute left-0 h-full w-[200%]"
            [style.top.px]="wave.y"
            [style.--dur]="wave.duration"
          >
            <path
              [attr.d]="wave.d"
              [attr.fill]="wave.fill"
              [attr.fill-opacity]="wave.opacity"
            />
          </svg>
        }
      </div>

      <div
        class="relative flex flex-col items-start justify-between gap-3 bg-[#0a1630] px-5 py-5 text-[13px] text-(--lime)/75 sm:flex-row sm:items-center md:px-10"
      >
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
          <p>© 2026 Hotel Bahía. Sistema de Gestión Hotelera.</p>
          <span
            class="rounded-full border border-(--lime)/20 px-2.5 py-0.5 font-mono text-[11px] text-(--lime)/90"
            data-testid="runtime-version"
          >
            Web v{{ webVersion }} ({{ webCommit }})
            @if (apiVersion(); as api) {
              · API v{{ api.version }} ({{ api.commit }})
            }
          </span>
        </div>
        <button
          type="button"
          (click)="scrollToTop()"
          class="group flex items-center gap-2 text-(--lime)"
        >
          <span class="at-link">Volver al amanecer</span>
          <svg
            viewBox="0 0 16 16"
            class="h-4 w-4 transition-transform duration-500 ease-(--ease-out) group-hover:-translate-y-1"
            aria-hidden="true"
          >
            <path
              d="M8 14V3M3.5 7.5 8 3l4.5 4.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </footer>
  `,
})
export class FooterComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly webVersion = environment.appVersion;
  readonly webCommit = environment.gitCommit;
  readonly apiVersion = signal<VersionInfo | null>(null);

  readonly stars = Array.from({ length: 34 }, (_, i) => ({
    left: (i * 37.3) % 100,
    top: (i * 23.7) % 46,
    size: i % 5 === 0 ? 3 : 2,
    duration: `${2.4 + (i % 7) * 0.5}s`,
    delay: `${(i % 9) * 0.35}s`,
  }));

  readonly waves = [
    {
      fill: '#1e4aa0',
      opacity: 0.35,
      duration: '26s',
      d: buildWavePath(14, 240),
      y: 0,
    },
    {
      fill: '#1e4aa0',
      opacity: 0.6,
      duration: '18s',
      d: buildWavePath(10, 200),
      y: 18,
    },
    {
      fill: '#0a1630',
      opacity: 1,
      duration: '12s',
      d: buildWavePath(8, 120),
      y: 40,
    },
  ];

  ngOnInit(): void {
    this.api.getVersion().subscribe({
      next: (info) => this.apiVersion.set(info),
      error: () => this.apiVersion.set(null),
    });
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
