import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogRoomType } from '../../core/models/hotel.models';
import { ApiService } from '../../core/services/api.service';
import { accordionExpand } from '../../shared/animations/route-animations';
import { RiseLinesComponent } from '../../shared/components/rise-lines.component';
import { SunMarkComponent } from '../../shared/components/sun-mark.component';
import { ScrollRevealDirective } from '../../shared/directives/scroll-reveal.directive';
import { BookingBarComponent } from './booking-bar.component';

interface PostcardPreview {
  name: string;
  subtitle: string;
  number: string;
  image: string;
  tint: string;
  size: string;
  sleeps: string;
  view: string;
  price: number;
  note: string;
}

const FALLBACK_POSTCARDS: PostcardPreview[] = [
  {
    name: 'Maré',
    subtitle: 'la marea',
    number: '01',
    image: '/images/hero.webp',
    tint: '#1f4fa3',
    size: '28 m²',
    sleeps: '2 huéspedes',
    view: 'Ventanal arqueado hacia la bahía',
    price: 240000,
    note: 'Despertar con el sonido de la marea bajando. El arco enmarca toda la costa como un cuadro vivo.',
  },
  {
    name: 'Nortada',
    subtitle: 'la brisa',
    number: '02',
    image: '/images/pool.webp',
    tint: '#e0a128',
    size: '38 m²',
    sleeps: '3 huéspedes',
    view: 'Terraza privada sobre la piscina',
    price: 340000,
    note: 'La brisa de la tarde refresca la terraza y deja el olor a sal y madera tibia hasta el ocaso.',
  },
  {
    name: 'Farol',
    subtitle: 'el faro',
    number: '03',
    image: '/images/detail.webp',
    tint: '#c2552e',
    size: '52 m²',
    sleeps: '4 huéspedes',
    view: 'Doble balcón frente al océano',
    price: 460000,
    note: 'Nuestra suite superior con azulejos pintados a mano y vista abierta al horizonte atlántico.',
  },
];

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    BookingBarComponent,
    RiseLinesComponent,
    SunMarkComponent,
    ScrollRevealDirective,
  ],
  animations: [accordionExpand],
  styles: [
    `
      .hero-dawn {
        animation: hero-dawn 2.4s cubic-bezier(0.65, 0, 0.35, 1) 0.25s both;
      }
      @keyframes hero-dawn {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }

      .hero-sun-rise {
        animation: hero-sun 2.4s cubic-bezier(0.16, 1, 0.3, 1) 0.2s both;
      }
      @keyframes hero-sun {
        from {
          transform: translateY(140%) scale(0.7);
          background-color: #e2683c;
        }
        to {
          transform: translateY(0%) scale(1);
          background-color: #f4b63f;
        }
      }

      .hero-arch-wipe {
        animation: hero-wipe 1.7s cubic-bezier(0.65, 0, 0.35, 1) 0.45s both;
      }
      @keyframes hero-wipe {
        from {
          clip-path: inset(100% 0% 0% 0%);
        }
        to {
          clip-path: inset(0% 0% 0% 0%);
        }
      }

      .hero-photo-zoom {
        animation: hero-zoom 2.4s cubic-bezier(0.16, 1, 0.3, 1) 0.55s both;
      }
      @keyframes hero-zoom {
        from {
          transform: scale(1.3);
        }
        to {
          transform: scale(1);
        }
      }

      .hero-letter {
        display: inline-block;
        animation: hero-letter 1.1s cubic-bezier(0.16, 1, 0.3, 1) var(--d, 0.9s) both;
      }
      @keyframes hero-letter {
        from {
          transform: translateY(110%) rotate(6deg);
        }
        to {
          transform: translateY(0%) rotate(0deg);
        }
      }

      .postcard-stage {
        perspective: 1600px;
      }
      .postcard-inner {
        transform-style: preserve-3d;
        transition: transform 0.9s cubic-bezier(0.7, 0, 0.2, 1);
      }
      .postcard-inner.is-flipped {
        transform: rotateY(180deg);
      }
      .postcard-face {
        backface-visibility: hidden;
      }
      .postcard-back {
        transform: rotateY(180deg);
      }
    `,
  ],
  template: `
    <!-- HERO -->
    <section
      #heroSection
      id="top"
      (pointermove)="onHeroPointerMove($event)"
      (pointerleave)="onHeroPointerLeave()"
      class="relative isolate overflow-hidden px-5 pt-24 pb-36 md:min-h-screen md:px-10 md:pt-24 md:pb-32"
    >
      <div
        aria-hidden="true"
        class="hero-dawn pointer-events-none absolute inset-0 -z-10 bg-[#c9d4e4]"
      ></div>

      <h1 class="sr-only">
        Hotel Bahía, hotel boutique costero con reservas en línea y operación hotelera integral
      </h1>

      <div
        class="relative mx-auto grid max-w-[1360px] grid-cols-1 items-stretch md:grid-cols-[1fr_auto_1fr]"
      >
        <div
          class="relative z-30 flex flex-col justify-between transition-transform duration-150 md:-mr-10"
          [style.transform]="'translateX(' + heroParallax() * -14 + '%)'"
        >
          <span
            class="font-display flex overflow-hidden pb-[0.12em] text-[clamp(5rem,10vw,10.2rem)] leading-[0.9] tracking-[-0.035em] md:mt-[9%]"
          >
            @for (ch of ['H', 'o', 't', 'e', 'l']; track $index) {
              <span class="hero-letter" [style.--d]="0.8 + $index * 0.065 + 's'">
                {{ ch }}
              </span>
            }
          </span>

          <p
            class="mt-4 hidden max-w-[30ch] text-[17px] leading-[1.55] text-(--ink-soft) md:block lg:text-[18px]"
          >
            Quince habitaciones encaladas sobre una bahía tranquila, donde la
            marea marca el ritmo y el desayuno se sirve hasta el mediodía.
          </p>
        </div>

        <div
          class="relative z-20 mx-auto mt-2 w-[min(86vw,420px)] md:mt-0 md:w-[min(33vw,470px)]"
        >
          <!-- Rising Sun -->
          <div
            aria-hidden="true"
            class="absolute top-[2%] -right-[20%] z-0 aspect-square w-[54%]"
            [style.transform]="'translateY(' + heroParallax() * -50 + '%)'"
          >
            <div class="hero-sun-rise h-full w-full rounded-full"></div>
            <svg
              viewBox="0 0 100 100"
              class="absolute -inset-[22%] h-[144%] w-[144%] text-(--sun)"
            >
              <g class="at-spin" style="transform-origin: 50px 50px">
                @for (ray of sunRays; track ray) {
                  <line
                    x1="50"
                    y1="3"
                    x2="50"
                    y2="9"
                    stroke="currentColor"
                    stroke-width="1.6"
                    stroke-linecap="round"
                    [attr.transform]="'rotate(' + ray * 15 + ' 50 50)'"
                  />
                }
              </g>
            </svg>
          </div>

          <!-- Arch border echo -->
          <div
            aria-hidden="true"
            class="hero-arch-wipe absolute -inset-x-3 -top-3 bottom-0 z-10 rounded-t-full border border-b-0 border-(--azul)/45"
          ></div>

          <!-- Arched photo -->
          <div
            class="relative z-10"
            [style.transform]="'scale(' + (1 + heroParallax() * 0.08) + ')'"
          >
            <div
              class="hero-arch-wipe relative aspect-[4/5] overflow-hidden rounded-t-full bg-(--linen)"
            >
              <img
                src="/images/hero.webp"
                alt="Habitación encalada del Hotel Bahía con ventana en arco hacia el mar"
                class="hero-photo-zoom h-full w-full object-cover object-[50%_55%]"
                draggable="false"
              />
            </div>
          </div>
        </div>

        <div
          class="relative z-30 flex flex-col justify-between transition-transform duration-150 md:-ml-10"
          [style.transform]="'translateX(' + heroParallax() * 14 + '%)'"
        >
          <span class="mt-2 flex items-baseline md:mt-[52%]">
            <span
              class="font-display inline-block pr-[0.12em] text-[clamp(4.4rem,9vw,9.2rem)] leading-[0.9] text-(--azul)"
            >
              &amp;
            </span>
            <span
              class="font-display flex overflow-hidden pb-[0.12em] text-[clamp(5rem,10vw,10.2rem)] leading-[0.9] tracking-[-0.035em]"
            >
              @for (ch of ['B', 'a', 'h', 'í', 'a']; track $index) {
                <span
                  class="hero-letter"
                  [style.--d]="1.2 + $index * 0.065 + 's'"
                >
                  {{ ch }}
                </span>
              }
            </span>
          </span>

          <div class="mt-6 flex items-center gap-4 md:mt-0 md:justify-end">
            <p
              class="text-right font-mono text-[12px] leading-[1.6] text-(--ink-soft)"
            >
              06°13′N 77°24′W<br />
              Bahía Solano, Colombia
            </p>
            <a
              routerLink="/habitaciones"
              class="group relative grid h-[104px] w-[104px] shrink-0 place-items-center text-(--ink)"
              aria-label="Ver catálogo de habitaciones"
            >
              <svg
                viewBox="0 0 120 120"
                class="absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <path
                    id="hb-ring"
                    d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0"
                  />
                </defs>
                <g class="at-spin" style="transform-origin: 60px 60px">
                  <text
                    font-size="9.4"
                    letter-spacing="0.9"
                    fill="currentColor"
                    font-family="DM Mono, monospace"
                  >
                    <textPath href="#hb-ring" textLength="286" lengthAdjust="spacing">
                      Quince cuartos · una bahía · todo el año ·
                    </textPath>
                  </text>
                </g>
              </svg>
              <span
                class="grid h-11 w-11 place-items-center rounded-full bg-(--sun) transition-transform duration-500 ease-(--ease-out) group-hover:scale-125"
              >
                <svg
                  viewBox="0 0 16 16"
                  class="h-4 w-4 transition-transform duration-500 ease-(--ease-out) group-hover:translate-y-0.5"
                  aria-hidden="true"
                >
                  <path
                    d="M8 2v11M3.5 8.5 8 13l4.5-4.5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </span>
            </a>
          </div>
        </div>

        <p
          class="mt-8 max-w-[34ch] text-[16px] leading-[1.55] text-(--ink-soft) md:hidden"
        >
          Quince habitaciones encaladas sobre una bahía tranquila, donde la
          marea marca el ritmo y el desayuno se sirve hasta el mediodía.
        </p>
      </div>

      <!-- Interactive TideLine SVG -->
      <svg
        #tideSvg
        class="pointer-events-none absolute inset-x-0 bottom-0 h-[110px] w-full"
        aria-hidden="true"
      >
        <path
          [attr.d]="backWavePath()"
          fill="none"
          stroke="var(--azul-soft)"
          stroke-width="1.5"
        />
        <path
          [attr.d]="frontWavePath()"
          fill="none"
          stroke="var(--azul)"
          stroke-width="2"
        />
      </svg>
    </section>

    <!-- HOUSE SECTION + INTERACTIVE TILE WALL -->
    <section id="house" class="px-5 pt-24 pb-28 md:px-10 md:pt-36 md:pb-40">
      <div
        class="mx-auto grid max-w-[1360px] grid-cols-12 gap-x-6 gap-y-14"
      >
        <div class="col-span-12 lg:col-span-7">
          <p
            appScrollReveal
            class="font-display max-w-[24ch] text-[clamp(1.9rem,3.3vw,3.15rem)] leading-[1.12] tracking-[-0.02em]"
          >
            Una casona marina frente a la ensenada,
            <span class="relative inline-block">
              <span
                appScrollReveal
                revealClass="reveal-brush"
                aria-hidden="true"
                class="absolute inset-x-[-0.08em] bottom-[0.06em] -z-10 h-[0.42em] rounded-[0.2em] bg-(--sun)/70"
              ></span>
              encalada cada primavera
            </span>
            , con quince habitaciones, mesa larga y el océano
            <span class="relative inline-block">
              <span
                appScrollReveal
                revealClass="reveal-brush"
                [revealDelay]="250"
                aria-hidden="true"
                class="absolute inset-x-[-0.08em] bottom-[0.06em] -z-10 h-[0.42em] rounded-[0.2em] bg-(--sun)/70"
              ></span>
              en cada ventana.
            </span>
          </p>

          <div
            appScrollReveal
            [revealDelay]="100"
            class="mt-10 grid max-w-[640px] gap-8 sm:grid-cols-2"
          >
            <p class="text-[16px] leading-[1.65] text-(--ink-soft)">
              Construida con cal artesanal, lino natural y azulejos esmaltados a
              mano, cada estancia combina descanso sereno con gestión digital en
              tiempo real.
            </p>
            <p class="text-[16px] leading-[1.65] text-(--ink-soft)">
              Desde la recepción sin fricciones hasta el minibar cargado al
              instante en tu cuenta, todo está diseñado para cuidar cada detalle
              de tu estadía.
            </p>
          </div>

          <ul
            class="mt-14 grid max-w-[720px] gap-6 border-t border-(--ink)/12 pt-8 sm:grid-cols-3"
          >
            <li appScrollReveal [revealDelay]="100">
              <p class="font-display text-[44px] leading-none text-(--azul)">
                15
              </p>
              <p class="mt-2 max-w-[20ch] text-[14px] leading-[1.5] text-(--ink-soft)">
                habitaciones en tres categorías frente al mar
              </p>
            </li>
            <li appScrollReveal [revealDelay]="180">
              <p class="font-display text-[44px] leading-none text-(--azul)">
                48h
              </p>
              <p class="mt-2 max-w-[20ch] text-[14px] leading-[1.5] text-(--ink-soft)">
                cancelación gratuita antes de tu check-in
              </p>
            </li>
            <li appScrollReveal [revealDelay]="260">
              <p class="font-display text-[44px] leading-none text-(--azul)">
                24/7
              </p>
              <p class="mt-2 max-w-[20ch] text-[14px] leading-[1.5] text-(--ink-soft)">
                disponibilidad real sin doble reserva
              </p>
            </li>
          </ul>
        </div>

        <div
          class="col-span-12 md:col-span-8 md:col-start-3 lg:col-span-5 lg:col-start-8 lg:pt-4"
        >
          <div
            class="grid grid-cols-4 overflow-hidden rounded-[10px] shadow-[0_30px_60px_-36px_rgba(13,28,59,0.6)]"
          >
            @for (tile of tiles(); track $index) {
              <button
                type="button"
                [attr.aria-label]="
                  'Azulejo ' + ($index + 1) + (tile.glazed ? ', dorado' : ', azul')
                "
                (pointerenter)="rotateTile($index)"
                (click)="toggleTileGlaze($index)"
                class="aspect-square"
              >
                <span
                  class="block h-full w-full transition-transform duration-700 ease-(--ease-out)"
                  [style.transform]="'rotate(' + tile.rotation + 'deg)'"
                >
                  <svg viewBox="0 0 100 100" class="h-full w-full" aria-hidden="true">
                    <rect width="100" height="100" fill="#fbf7ee" />
                    <path
                      d="M0 0 H46 A46 46 0 0 1 0 46 Z"
                      [attr.fill]="tile.glazed ? 'var(--sun)' : 'var(--azul)'"
                      class="transition-[fill] duration-500"
                    />
                    <path d="M0 0 H30 A30 30 0 0 1 0 30 Z" fill="#fbf7ee" />
                    <path
                      d="M0 0 H16 A16 16 0 0 1 0 16 Z"
                      [attr.fill]="tile.glazed ? 'var(--coral)' : 'var(--azul-soft)'"
                      class="transition-[fill] duration-500"
                    />
                    <g transform="translate(64 64)">
                      @for (r of [45, 135, 225, 315]; track r) {
                        <path
                          d="M0 0 C6 -10 6 -20 0 -26 C-6 -20 -6 -10 0 0"
                          [attr.fill]="tile.glazed ? 'var(--sun)' : 'var(--azul)'"
                          [attr.transform]="'rotate(' + r + ')'"
                          class="transition-[fill] duration-500"
                        />
                      }
                      <circle
                        r="4.5"
                        [attr.fill]="tile.glazed ? 'var(--coral)' : 'var(--azul-soft)'"
                      />
                    </g>
                    <path
                      d="M100 100 H86 A14 14 0 0 1 100 86 Z"
                      [attr.fill]="tile.glazed ? 'var(--sun)' : 'var(--azul)'"
                    />
                    <rect
                      x="0.5"
                      y="0.5"
                      width="99"
                      height="99"
                      fill="none"
                      stroke="#13213d"
                      stroke-opacity="0.08"
                    />
                  </svg>
                </span>
              </button>
            }
          </div>
          <div
            class="mt-4 flex items-center justify-between gap-4 text-[13px] text-(--ink-soft)"
          >
            <p>Pasa el cursor para girar un azulejo, clic para esmaltarlo.</p>
            <button
              type="button"
              (click)="resetTiles()"
              class="at-link shrink-0 text-(--ink)"
            >
              Reiniciar mural
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- ROOMS POSTCARD DECK -->
    <section id="rooms" class="px-5 py-24 md:px-10 md:py-36">
      <div
        class="mx-auto grid max-w-[1360px] grid-cols-12 gap-x-6 gap-y-14"
      >
        <div class="col-span-12 lg:col-span-4">
          <h2
            class="font-display text-[clamp(2.6rem,4.3vw,4.1rem)] leading-[0.98] tracking-[-0.03em]"
          >
            <app-rise-lines
              [lines]="['Tres categorías,', 'enviadas a casa', 'como postales.']"
              [accentIndices]="[2]"
            />
          </h2>
          <p
            appScrollReveal
            [revealDelay]="150"
            class="mt-6 max-w-[34ch] text-[16px] leading-[1.6] text-(--ink-soft)"
          >
            Elige una postal de la lista o voltéala para descubrir sus
            amenidades, tarifa por noche y reservar en línea.
          </p>

          <ul
            class="mt-10 border-t border-(--ink)/12"
            aria-label="Categorías de habitación"
          >
            @for (room of postcards(); track room.name; let i = $index) {
              <li class="border-b border-(--ink)/12">
                <button
                  type="button"
                  (click)="selectPostcard(i)"
                  [attr.aria-current]="activeCardIndex() === i"
                  class="group flex w-full items-center gap-4 py-3.5 text-left"
                >
                  <span class="relative grid h-4 w-4 place-items-center">
                    @if (activeCardIndex() === i) {
                      <span
                        class="absolute inset-0 rounded-full bg-(--sun)"
                      ></span>
                    }
                  </span>
                  <span class="font-mono text-[12px] text-(--ink-soft)">{{
                    room.number
                  }}</span>
                  <span
                    class="font-display text-[22px] transition-[transform,color] duration-500 ease-(--ease-out) group-hover:translate-x-1.5"
                    [class.text-(--azul)]="activeCardIndex() === i"
                  >
                    {{ room.name }}
                  </span>
                  <span class="ml-auto font-mono text-[12.5px] text-(--ink-soft)">
                    desde \${{ room.price | number: '1.0-0' }}
                  </span>
                </button>
              </li>
            }
          </ul>

          <a
            routerLink="/habitaciones"
            class="at-link mt-6 inline-block text-[14.5px] font-medium text-(--azul)"
          >
            Explorar catálogo completo y filtrar por fechas →
          </a>
        </div>

        <div
          class="col-span-12 flex flex-col items-center lg:col-span-8 lg:pt-10"
        >
          @if (activePostcard(); as card) {
            <div
              class="postcard-stage relative aspect-[4/5] w-[min(84vw,400px)] md:aspect-[3/2] md:w-[min(64vw,660px)]"
            >
              <div
                class="postcard-inner relative h-full w-full cursor-pointer rounded-[6px] shadow-[0_2px_0_rgba(19,33,61,0.05),0_28px_50px_-28px_rgba(13,28,59,0.55)]"
                [class.is-flipped]="cardFlipped()"
                role="button"
                tabindex="0"
                [attr.aria-label]="'Voltear postal de ' + card.name"
                (click)="cardFlipped.set(!cardFlipped())"
                (keydown.enter)="cardFlipped.set(!cardFlipped())"
                (keydown.space)="$event.preventDefault(); cardFlipped.set(!cardFlipped())"
              >
                <!-- Front -->
                <div
                  class="postcard-face at-paper absolute inset-0 rounded-[6px] p-2.5 md:p-3"
                >
                  <div
                    class="relative h-full w-full overflow-hidden rounded-[3px] bg-(--linen)"
                  >
                    <img
                      [src]="card.image"
                      [alt]="'Habitación ' + card.name"
                      class="h-full w-full object-cover"
                    />
                    <div
                      class="absolute inset-0"
                      [style.background]="
                        'linear-gradient(to top, ' +
                        card.tint +
                        'e6 0%, ' +
                        card.tint +
                        '55 34%, transparent 62%)'
                      "
                    ></div>
                    <span
                      class="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-(--sun) font-mono text-[12px] text-(--ink)"
                    >
                      {{ card.number }}
                    </span>
                    <div
                      class="absolute bottom-4 left-5 text-(--lime) md:bottom-6 md:left-7"
                    >
                      <p class="font-hand text-[24px] leading-none md:text-[28px]">
                        Saludos desde
                      </p>
                      <p
                        class="font-display text-[clamp(2.6rem,6vw,4.8rem)] leading-[0.92] tracking-[-0.03em]"
                      >
                        {{ card.name }}
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Back -->
                <div
                  class="postcard-face postcard-back at-paper absolute inset-0 grid grid-rows-[1fr_auto] gap-4 rounded-[6px] p-5 md:grid-cols-[1.1fr_1fr] md:grid-rows-1 md:gap-0 md:p-7"
                >
                  <div
                    class="flex flex-col justify-between md:border-r md:border-(--ink)/15 md:pr-7"
                  >
                    <p class="font-mono text-[11px] text-(--ink-soft)">
                      Categoría {{ card.number }}, {{ card.subtitle }}
                    </p>
                    <p
                      class="font-hand text-[22px] leading-[1.2] text-(--azul) md:text-[26px]"
                    >
                      {{ card.note }}
                    </p>
                    <p class="font-hand text-[24px] text-(--azul)">Rosa x</p>
                  </div>

                  <div class="relative flex flex-col justify-between md:pl-7">
                    <div class="absolute -top-1 right-0 flex items-start">
                      <span
                        class="at-stamp relative block h-[84px] w-[72px] rotate-3 p-[6px]"
                      >
                        <span
                          class="flex h-full w-full flex-col items-center justify-between p-1.5 text-(--lime)"
                          [style.backgroundColor]="card.tint"
                        >
                          <app-sun-mark svgClass="h-6 w-6 text-(--lime)" />
                          <span class="font-mono text-[9px] leading-none">
                            \${{ card.price / 1000 | number: '1.0-0' }}k
                          </span>
                        </span>
                      </span>
                    </div>

                    <ul class="mt-auto space-y-2.5 pt-24 text-[14px] md:pt-0">
                      <li class="border-b border-(--ink)/15 pb-1.5">
                        {{ card.name }}
                      </li>
                      <li class="border-b border-(--ink)/15 pb-1.5">
                        {{ card.size }}, {{ card.sleeps }}
                      </li>
                      <li class="border-b border-(--ink)/15 pb-1.5">
                        {{ card.view }}
                      </li>
                      <li class="border-b border-(--ink)/15 pb-1.5 font-mono">
                        Desde \${{ card.price | number: '1.0-0' }} COP / noche
                      </li>
                    </ul>

                    <a
                      routerLink="/habitaciones"
                      (click)="$event.stopPropagation()"
                      class="group mt-4 flex items-center gap-2 self-start text-[14px] font-medium text-(--azul)"
                    >
                      <span class="at-link">Reservar esta categoría</span>
                      <span>→</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          }

          <div class="mt-10 flex items-center gap-5">
            <button
              type="button"
              (click)="prevPostcard()"
              aria-label="Categoría anterior"
              class="grid h-12 w-12 place-items-center rounded-full border border-(--ink)/20 transition-[background-color,color,transform] duration-500 ease-(--ease-out) hover:-translate-x-1 hover:bg-(--ink) hover:text-(--lime)"
            >
              ←
            </button>
            <button
              type="button"
              (click)="cardFlipped.set(!cardFlipped())"
              class="min-w-[165px] rounded-full border border-(--ink)/20 px-5 py-3 text-[14px] transition-colors duration-300 hover:bg-(--linen)"
            >
              {{ cardFlipped() ? 'Ver fotografía' : 'Leer el reverso' }}
            </button>
            <button
              type="button"
              (click)="nextPostcard()"
              aria-label="Siguiente categoría"
              class="grid h-12 w-12 place-items-center rounded-full border border-(--ink)/20 transition-[background-color,color,transform] duration-500 ease-(--ease-out) hover:translate-x-1 hover:bg-(--ink) hover:text-(--lime)"
            >
              →
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- ONE DAY SLOWLY SECTION -->
    <section id="day" class="px-3 py-10 md:px-6 md:py-16">
      <div
        class="mx-auto max-w-[1440px] overflow-hidden rounded-[28px] px-5 pt-14 pb-10 transition-colors duration-1000 ease-(--ease-out) md:px-12 md:pt-20 md:pb-16"
        [style.background-color]="daySkies[activeMoment()]"
      >
        <div class="mx-auto max-w-[1280px]">
          <div
            class="flex flex-col justify-between gap-6 md:flex-row md:items-end"
          >
            <h2
              class="font-display text-[clamp(2.8rem,5.4vw,5rem)] leading-[0.98] tracking-[-0.03em]"
            >
              <app-rise-lines
                [lines]="['Un día aquí,', 'sin prisa.']"
                [accentIndices]="[1]"
              />
            </h2>
            <p class="max-w-[36ch] text-[16px] leading-[1.6] text-(--ink-soft)">
              Nada tiene afán salvo la marea. Así transcurre un día frente a la
              bahía cuando dejas el reloj guardado.
            </p>
          </div>

          <div class="mt-10 grid gap-10 md:mt-12 md:grid-cols-12 md:gap-6">
            <ul class="md:col-span-7" aria-label="Momentos del día">
              @for (item of moments; track item.time; let i = $index) {
                <li class="border-t border-(--ink)/15 last:border-b">
                  <button
                    type="button"
                    (click)="activeMoment.set(i)"
                    [attr.aria-expanded]="activeMoment() === i"
                    class="grid w-full grid-cols-[64px_1fr] items-baseline gap-x-4 py-4 text-left md:grid-cols-[84px_1fr] md:py-5"
                  >
                    <span
                      class="font-mono text-[13px] transition-colors duration-500"
                      [class.text-(--ink)]="activeMoment() === i"
                      [class.text-(--ink-soft)]="activeMoment() !== i"
                    >
                      {{ item.time }}
                    </span>
                    <span>
                      <span
                        class="font-display block text-[clamp(1.5rem,2.4vw,2.25rem)] leading-[1.1] transition-[transform,opacity] duration-500 ease-(--ease-out)"
                        [class.translate-x-2]="activeMoment() === i"
                        [class.opacity-100]="activeMoment() === i"
                        [class.opacity-45]="activeMoment() !== i"
                      >
                        {{ item.title }}
                      </span>
                      @if (activeMoment() === i) {
                        <span @accordionExpand class="block overflow-hidden">
                          <span
                            class="block max-w-[46ch] pt-2 pl-2 text-[15px] leading-[1.6] text-(--ink-soft)"
                          >
                            {{ item.text }}
                          </span>
                        </span>
                      }
                    </span>
                  </button>
                </li>
              }
            </ul>

            <div class="relative hidden md:col-span-5 md:block">
              <div
                class="sticky top-28 aspect-[4/5] overflow-hidden rounded-[18px] bg-(--linen)"
              >
                <img
                  [src]="moments[activeMoment()].image"
                  [alt]="moments[activeMoment()].title"
                  class="h-full w-full object-cover transition-transform duration-700 ease-(--ease-out)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- LETTERS FROM GUEST BOOK -->
    <section id="letters" class="px-5 py-24 md:px-10 md:py-36">
      <div class="mx-auto max-w-[1360px]">
        <div
          class="flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <h2
            class="font-display text-[clamp(2.8rem,5.4vw,5rem)] leading-[0.98] tracking-[-0.03em]"
          >
            <app-rise-lines
              [lines]="['Cartas del', 'libro de huéspedes.']"
              [accentIndices]="[1]"
            />
          </h2>
          <p class="max-w-[34ch] text-[16px] leading-[1.6] text-(--ink-soft)">
            Quienes nos visitan dejan una postal sobre la mesa antes de partir.
          </p>
        </div>

        <div class="mt-14 grid gap-8 md:mt-20 md:grid-cols-3 md:gap-6">
          @for (letter of letters; track letter.from; let i = $index) {
            <article
              appScrollReveal
              [revealDelay]="i * 120"
              class="at-paper relative flex min-h-[300px] flex-col rounded-[6px] p-6 shadow-[0_2px_0_rgba(19,33,61,0.04),0_26px_44px_-30px_rgba(13,28,59,0.55)] transition-transform duration-500 ease-(--ease-out) hover:rotate-0 hover:scale-[1.02] md:p-7"
              [style.transform]="'rotate(' + letter.tilt + 'deg)'"
            >
              <div class="flex items-start justify-between">
                <span class="font-mono text-[11px] text-(--ink-soft)">
                  {{ letter.city | uppercase }} · {{ letter.date | uppercase }}
                </span>
                <span
                  class="at-stamp relative block h-[70px] w-[58px] rotate-2 p-[6px]"
                >
                  <span
                    class="flex h-full w-full flex-col items-center justify-between p-1.5 text-(--lime)"
                    [style.backgroundColor]="letter.stamp"
                  >
                    <app-sun-mark svgClass="h-5 w-5 text-(--lime)" />
                    <span class="font-mono text-[8px] leading-none">HB</span>
                  </span>
                </span>
              </div>
              <p class="font-hand mt-6 text-[26px] leading-[1.18] text-(--azul)">
                {{ letter.text }}
              </p>
              <p class="mt-auto pt-6 text-[14px]">
                <span class="font-medium">{{ letter.from }}</span>
                <span class="text-(--ink-soft)">, {{ letter.city }}</span>
              </p>
            </article>
          }
        </div>
      </div>
    </section>

    <app-booking-bar />
  `,
})
export class HomePageComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly api = inject(ApiService);

  @ViewChild('tideSvg') tideSvg?: ElementRef<SVGSVGElement>;

  readonly sunRays = Array.from({ length: 24 }, (_, i) => i);
  readonly heroParallax = signal(0);
  readonly frontWavePath = signal('');
  readonly backWavePath = signal('');

  readonly postcards = signal<PostcardPreview[]>(FALLBACK_POSTCARDS);
  readonly activeCardIndex = signal(0);
  readonly cardFlipped = signal(false);

  readonly daySkies = ['#dfe7ee', '#f2ecdb', '#f7e6b4', '#f5d6ad', '#efb898'];
  readonly activeMoment = signal(0);

  readonly moments = [
    {
      time: '07:10',
      title: 'Baño en marea baja',
      text: 'La ensenada se abre en piscinas tibias de roca. Las toallas esperan limpias al pie de la escalera.',
      image: '/images/pool.webp',
    },
    {
      time: '09:00',
      title: 'Desayuno en la mesa larga',
      text: 'Pan tibio de la casa, fruta tropical de la región y café recién molido hasta el mediodía.',
      image: '/images/breakfast.webp',
    },
    {
      time: '12:30',
      title: 'Taller de azulejos en el patio',
      text: 'Pinta un azulejo azul a mano bajo la sombra del patio interior y llévalo contigo al partir.',
      image: '/images/detail.webp',
    },
    {
      time: '16:00',
      title: 'Tarde de olas y brisa',
      text: 'Tabla, caminata por los senderos costeros o lectura en la terraza con bebidas del minibar.',
      image: '/images/hero.webp',
    },
  ];

  readonly letters = [
    {
      from: 'Clara & Jonas',
      city: 'Medellín',
      date: '14 Junio',
      text: 'Vinimos por tres noches y nos quedamos seis. La vista desde el arco se convirtió en nuestro único reloj.',
      stamp: '#1f4fa3',
      tilt: -3,
    },
    {
      from: 'Amara',
      city: 'Cali',
      date: '2 Septiembre',
      text: 'Desayunar en la mesa larga con desconocidos que ya eran amigos al segundo café. ¡Gracias, Rosa!',
      stamp: '#e0a128',
      tilt: 2.5,
    },
    {
      from: 'Familia Okafor',
      city: 'Bogotá',
      date: '28 Abril',
      text: 'Los niños pintaron azulejos, leímos en la hamaca y nadie miró el teléfono hasta el regreso.',
      stamp: '#c2552e',
      tilt: -2,
    },
  ];

  readonly tiles = signal(
    Array.from({ length: 16 }, (_, i) => {
      const row = Math.floor(i / 4);
      const col = i % 4;
      const base =
        [
          [0, 90],
          [270, 180],
        ][row % 2][col % 2] + 180;
      return { rotation: base, initial: base, glazed: false };
    }),
  );

  private rafId = 0;
  private animTime = 0;
  private lastFrame = 0;
  private cursorX = 400;
  private targetX = 400;
  private energy = 0;
  private targetEnergy = 0;
  private reducedMotion = false;

  activePostcard(): PostcardPreview | undefined {
    return this.postcards()[this.activeCardIndex()];
  }

  ngOnInit(): void {
    this.api.getCatalog().subscribe({
      next: (catalog: CatalogRoomType[]) => {
        if (catalog.length === 0) return;
        this.postcards.set(
          catalog.map((rt, index) => ({
            name: rt.name,
            subtitle: rt.viewDescription || 'frente al mar',
            number: String(index + 1).padStart(2, '0'),
            image: rt.imageUrls[0] || '/images/hero.webp',
            tint: rt.tint || '#1f4fa3',
            size: `${rt.sizeSqm} m²`,
            sleeps: `Hasta ${rt.capacity} huéspedes`,
            view: rt.viewDescription || 'Vista costera',
            price: rt.basePrice,
            note: rt.description,
          })),
        );
      },
      error: () => {
        // Keep editorial fallback postcards when API is offline
      },
    });
  }

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') return;
    this.reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const width = this.tideSvg?.nativeElement.clientWidth || 1200;
    this.cursorX = width / 2;
    this.targetX = width / 2;
    this.lastFrame = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      if (!this.reducedMotion) {
        this.animTime += dt;
      }
      this.cursorX += (this.targetX - this.cursorX) * 0.08;
      this.energy += (this.targetEnergy - this.energy) * 0.05;
      this.targetEnergy *= 0.985;

      const svgWidth = this.tideSvg?.nativeElement.clientWidth || 1200;
      this.frontWavePath.set(this.buildTidePath(svgWidth, 0, 7, 62, 30));
      this.backWavePath.set(this.buildTidePath(svgWidth, 1.8, 5, 44, 18));

      if (!this.reducedMotion) {
        this.rafId = requestAnimationFrame(draw);
      }
    };

    this.rafId = requestAnimationFrame(draw);
  }

  ngOnDestroy(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
    }
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    const progress = Math.min(1, Math.max(0, window.scrollY / 700));
    this.heroParallax.set(progress);
  }

  onHeroPointerMove(event: PointerEvent): void {
    const svg = this.tideSvg?.nativeElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    this.targetX = event.clientX - rect.left;
    this.targetEnergy = 1;
  }

  onHeroPointerLeave(): void {
    this.targetEnergy = 0;
  }

  selectPostcard(index: number): void {
    this.activeCardIndex.set(index);
    this.cardFlipped.set(false);
  }

  nextPostcard(): void {
    const len = this.postcards().length;
    this.activeCardIndex.update((i) => (i + 1) % len);
    this.cardFlipped.set(false);
  }

  prevPostcard(): void {
    const len = this.postcards().length;
    this.activeCardIndex.update((i) => (i - 1 + len) % len);
    this.cardFlipped.set(false);
  }

  rotateTile(index: number): void {
    this.tiles.update((all) =>
      all.map((t, i) => (i === index ? { ...t, rotation: t.rotation + 90 } : t)),
    );
  }

  toggleTileGlaze(index: number): void {
    this.tiles.update((all) =>
      all.map((t, i) => (i === index ? { ...t, glazed: !t.glazed } : t)),
    );
  }

  resetTiles(): void {
    this.tiles.update((all) =>
      all.map((t) => ({ ...t, rotation: t.initial, glazed: false })),
    );
  }

  private buildTidePath(
    width: number,
    phase: number,
    amp: number,
    base: number,
    push: number,
  ): string {
    let d = '';
    for (let x = 0; x <= width + 12; x += 12) {
      const hump = Math.exp(-((x - this.cursorX) ** 2) / (2 * 110 ** 2));
      const ripple =
        Math.sin((x - this.cursorX) * 0.045 - this.animTime * 5) * hump;
      const y =
        base +
        Math.sin(x * 0.011 + this.animTime * 1.1 + phase) * amp +
        Math.sin(x * 0.027 - this.animTime * 0.7 + phase) * amp * 0.45 -
        this.energy * push * hump +
        ripple * this.energy * 5;
      d += `${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`;
    }
    return d;
  }
}
