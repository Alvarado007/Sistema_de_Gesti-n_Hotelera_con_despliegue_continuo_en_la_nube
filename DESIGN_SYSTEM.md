# Sistema de Diseño — Hotel Bahía

> Extraído del template de referencia `alder-tide-astro-template-v1/` para su implementación fiel en **Angular** (`frontend/`).
> La identidad visual evoca la arquitectura costera encalada, el azulejo azul atlántico, la luz solar cambiante del día y la textura de papel postal.

---

## 1. Paleta de Colores Exacta

### 1.1 Tokens Principales (CSS Custom Properties)

| Token CSS | Hex / Valor | Uso Semántico |
| :--- | :--- | :--- |
| `--lime` | `#f7f2e7` | Superficies elevadas claras (barra de navegación al hacer scroll, píldora de `BookingBar`, texto claro sobre fondos oscuros) |
| `--linen` | `#e9dfcc` | Fondo de reserva para fotos (`Photo`), estado hover/activo suave en botones y píldoras |
| `--sand` | `#d8c7a6` | Arena cálida / soporte neutro secundario |
| `--azul` | `#1e4aa0` | Acento primario (azulejo): palabras destacadas en títulos, botones primarios, curvas de marea, `focus-visible`, textos manuscritos |
| `--azul-soft` | `#8fb0dd` | Azul suave para segunda línea de ola (`TideLine` trasera) y etiquetas secundarias sobre fondo `--night` |
| `--ink` | `#13213d` | Texto principal (tinta azul marino profundo), bordes con baja opacidad, ejes de gráficas |
| `--ink-soft` | `#4a5672` | Texto secundario, descripciones, coordenadas, etiquetas de formulario y subtítulos |
| `--sun` | `#f4b63f` | Acento solar cálido: CTA principal ("Reservar" / "Check availability"), sol del Hero, punto activo de habitación, selección de texto, media luna del Footer |
| `--coral` | `#e2683c` | Sol naciente / atardecer (`Hero` inicial y hora > 18:30 en `Nav`/`Day`), acento cálido de alerta/temporada |
| `--night` | `#0d1c3b` | Fondo del `Footer` nocturno y paneles de contraste máximo |

### 1.2 Fondos Dinámicos y Superficies Especiales

* **Fondo base de documento (`html`):** `#f4f0e6` (con `scrollbar-color: #1e4aa0 #f4f0e6`).
* **Progresión cromática por scroll (del amanecer al atardecer):**
  `#f4f0e6` (0%) → `#f8f2e1` (30%) → `#f8ead4` (60%) → `#f5dcc8` (85%) → `#f1d2c4` (100%).
* **Velo de amanecer inicial en Hero:** `#c9d4e4` (se desvanece a transparente en 2.4 s).
* **Papel postal (`.at-paper`):** Fondo `#fffaf0` con trama de puntos sutiles:
  `radial-gradient(rgba(19, 33, 61, 0.05) 1px, transparent 1px)` en grilla de `5px 5px`.
* **Sello postal (`.at-stamp`):** Borde perforado blanco `#fffdf8` mediante máscara radial (`8px 8px`).
* **Tintes de cielo por momento del día (`Day`):** `#dfe7ee`, `#f2ecdb`, `#f7e6b4`, `#f5d6ad`, `#efb898`.
* **Tintes por categoría/tarjeta de habitación (`Rooms`):** `#1f4fa3` (Maré), `#2a63c4` (Azulejo), `#e0a128` (Nortada), `#3c7a6a` (Salgueiro), `#c2552e` (Farol).
* **Olas y barra inferior del Footer:** `#1e4aa0` (opacidades `0.35` y `0.6`) y `#0a1630` (opacidad `1`).
* **Selección de texto (`::selection`):** Fondo `#f4b63f`, texto `#13213d`.

---

## 2. Tipografía

### 2.1 Familias y Carga (Google Fonts)

```css
@import url('https://fonts.googleapis.com/css2?family=Young+Serif&family=Figtree:wght@400;500;600&family=Caveat:wght@500;600&family=DM+Mono:wght@400;500&display=swap');
```

| Clase / Rol | Familia | Pesos | Uso |
| :--- | :--- | :--- | :--- |
| `.font-display` | `'Young Serif', ui-serif, Georgia, serif` | `400` | Titulares Hero, H2 de secciones, nombres de habitación, cifras destacadas |
| Base (`.at`) | `'Figtree', ui-sans-serif, sans-serif` | `400`, `500`, `600` | Cuerpo de texto, controles UI, botones, tablas y formularios |
| `.font-hand` | `'Caveat', cursive` | `500`, `600` | Notas manuscritas en postales, dedicatorias, anotaciones al margen |
| `.font-mono` | `'DM Mono', ui-monospace, monospace` | `400`, `500` | Códigos, numeración de habitaciones (`01`, `02`), horas, precios, coordenadas, métricas |

* **Suavizado global:** `-webkit-font-smoothing: antialiased;`
* **Cifras alineadas:** Usar `font-variant-numeric: tabular-nums` (`tabular-nums`) en relojes, precios, contadores y métricas administrativas.

### 2.2 Escala Tipográfica, Interlineado y Tracking

| Elemento | Tamaño | `line-height` | `letter-spacing` |
| :--- | :--- | :--- | :--- |
| Título Hero (`Hotel` / `Bahía`) | `clamp(5.2rem, 10.4vw, 10.5rem)` | `0.9` | `-0.035em` |
| Ampersand Hero (`&`) | `clamp(4.6rem, 9.4vw, 9.5rem)` | `0.9` | normal |
| Wordmark Footer | `clamp(4.2rem, 15.5vw, 15rem)` | `0.95` | `-0.04em` |
| H2 de Sección (`RiseLines`) | `clamp(2.6rem, 4.3vw, 4.1rem)` / `clamp(2.8rem, 5.4vw, 5rem)` | `0.98` | `-0.03em` |
| H2 Footer | `clamp(2.8rem, 6vw, 5.6rem)` | `0.98` | `-0.03em` |
| Manifiesto editorial (`House`) | `clamp(1.9rem, 3.3vw, 3.15rem)` | `1.12` | `-0.02em` |
| Ítem de lista display (`Day` / `Rooms`) | `clamp(1.5rem, 2.4vw, 2.25rem)` / `22px` | `1.1` | normal |
| Cuerpo principal | `16px` – `18px` | `1.55` – `1.65` | normal |
| Controles / Botones / Tablas | `14px` – `15px` | `1.5` | normal |
| Metadatos / Etiquetas mono | `10.5px` – `13px` | `1.6` (reloj/coords) | `0.9` – `1.6` en texto circular SVG |
| Notas manuscritas (`.font-hand`) | `22px` – `28px` | `1.18` – `1.2` | normal |

---

## 3. Bordes, Delineados, Radios, Sombras y Rejillas

### 3.1 Bordes y Líneas Divisorias (Hairlines)

El sistema evita recuadros pesados y prioriza **líneas divisorias finas de `1px`** con tinta translúcida:
* **Divisores horizontales / listas / tablas:** `1px solid rgba(19, 33, 61, 0.12)` (`border-(--ink)/12`) o `0.15` (`border-(--ink)/15`).
* **Divisores sobre fondo oscuro (`Footer`):** `1px solid rgba(247, 242, 231, 0.15)` (`border-(--lime)/15`).
* **Botones secundarios circulares / píldora:** `1px solid rgba(19, 33, 61, 0.20)` (`border-(--ink)/20`).
* **Eco de arco en Hero:** `1px solid rgba(30, 74, 160, 0.45)` con `border-bottom: 0` y `rounded-t-full`.
* **Anillo de accesibilidad (`:focus-visible`):** `outline: 2px solid #1e4aa0; outline-offset: 3px; border-radius: 4px;`.

### 3.2 Radios de Borde

| Componente | Radio |
| :--- | :--- |
| Botones, barra de navegación, `BookingBar`, chips, indicadores | `9999px` (`rounded-full`) |
| Arco Hero (fotografía y contorno) | `rounded-t-full` (semicírculo superior + base recta) |
| Bloques de sección y `Footer` superior | `28px` (`rounded-[28px]` / `rounded-t-[28px]`) |
| Popovers (`BookingBar` calendario/huéspedes) | `22px` |
| Tarjetas analíticas / gráficas (`TideChart`) | `20px` |
| Tarjetas de fotografía adherida (`Day`) | `18px` |
| Contenedor de mosaico (`TileWall`) | `10px` |
| Postales, tarjetas de habitación y cartas (`Rooms`, `Letters`) | `6px` (con foto interior `3px`) |

### 3.3 Sombras

* **Navbar al hacer scroll:** `0 1px 0 rgba(19, 33, 61, 0.08), 0 10px 30px -18px rgba(19, 33, 61, 0.35)`
* **Postales y cartas (`.at-paper`):** `0 2px 0 rgba(19, 33, 61, 0.05), 0 28px 50px -28px rgba(13, 28, 59, 0.55)`
* **BookingBar píldora:** `0 24px 50px -24px rgba(13, 28, 59, 0.6), 0 0 0 1px rgba(19, 33, 61, 0.08)`
* **Popover BookingBar:** `0 30px 60px -30px rgba(13, 28, 59, 0.55), 0 0 0 1px rgba(19, 33, 61, 0.08)`
* **Gráfica / panel principal:** `0 30px 60px -40px rgba(13, 28, 59, 0.6), 0 0 0 1px rgba(19, 33, 61, 0.06)`
* **Aura del sol (`Day`):** `0 0 0 10px rgba(244, 182, 63, 0.18)`
* **Media luna en Footer:** `inset -14px 6px 0 0 var(--sun)`

### 3.4 Textura Especial `.at-stamp`

```css
.at-stamp {
  background: #fffdf8;
  -webkit-mask:
    radial-gradient(circle at 4px 4px, transparent 2.6px, #000 3px) -4px -4px / 8px 8px,
    linear-gradient(#000 0 0) content-box;
  mask:
    radial-gradient(circle at 4px 4px, transparent 2.6px, #000 3px) -4px -4px / 8px 8px,
    linear-gradient(#000 0 0) content-box;
  padding: 6px;
}
```

### 3.5 Espaciados y Rejillas (Layouts)

* **Contenedor máximo estándar:** `max-width: 1360px` centrado (`margin-inline: auto`), padding lateral `20px` (`px-5`) en móvil y `40px` (`md:px-10`) en desktop.
* **Contenedor amplio de sección (`Day`):** `max-width: 1440px` con padding interno `px-5 md:px-12`.
* **Ritmo vertical entre secciones:** `py-24 md:py-36` (96 px móvil / 144 px desktop).
* **Rejilla editorial:** 12 columnas (`grid-cols-12`, `gap-x-6`, `gap-y-12` / `gap-y-14`):
  * Patrón asimétrico `4 / 8` columnas para catálogo/analítica (`lg:col-span-4` controles + `lg:col-span-8` visor).
  * Patrón `7 / 5` columnas para paneles de detalle/operación.
  * Patrón `3` columnas para tarjetas o métricas comparativas (`md:grid-cols-3`).
* **Hero:** `grid-cols-1` en móvil y `md:grid-cols-[1fr_auto_1fr]` en desktop, con solapamiento tipográfico (`md:-mr-10` / `md:-ml-10`) sobre el arco central (`aspect-[4/5]`, ancho `min(33vw, 470px)`).
* **Puntos de quiebre (breakpoints):** `sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`.

---

## 4. Catálogo de Animaciones, Microinteracciones y Traducción a Angular

### 4.1 Curvas de Aceleración Globales

* **`EASE_OUT`:** `cubic-bezier(0.16, 1, 0.3, 1)` (desaceleración editorial fluida; usada en prácticamente todas las entradas, subrayados y rellenos de botones).
* **`EASE_IN_OUT`:** `cubic-bezier(0.65, 0, 0.35, 1)` (usada en revelados por `clip-path` y disolución del amanecer).
* **`EASE_FLIP`:** `cubic-bezier(0.7, 0, 0.2, 1)` (giro 3D de postales en `900ms`).

### 4.2 Tabla de Animaciones y Estrategia en Angular

| Componente / Patrón | Comportamiento en el Template | Traducción en Angular (`frontend/`) |
| :--- | :--- | :--- |
| **1. `RiseLines` (Titulares al hacer scroll)** | Cada línea tiene `overflow: hidden` y sube desde `translateY(105%) rotate(2deg)` a `0% / 0deg` en `1.05s` (`EASE_OUT`) con escalonamiento `delay + i * 0.09s` al entrar al 50% en viewport (`once: true`). | Componente/directiva standalone `appReveal` con `IntersectionObserver` (`threshold: 0.3–0.5`, desconectado tras dispararse) que añade clase `.is-visible` + transición CSS con `--delay` por índice. |
| **2. `FadeUp` (Bloques al hacer scroll)** | Entra desde `opacity: 0; translateY(28px)` a `1 / 0` en `0.9s` (`EASE_OUT`). | Directiva reutilizable `ScrollRevealDirective` (`[appScrollReveal]`) usando `IntersectionObserver` + clases CSS `.reveal-fade-up`. |
| **3. `.at-link` (Subrayado deslizante)** | Línea inferior `1.5px` con `background-size: 0 1.5px` alineada a la derecha que crece a `100%` desde la izquierda al hacer `:hover`/`:focus-visible` en `0.55s` (`EASE_OUT`). | Regla CSS pura global `.at-link` en `styles.css`. |
| **4. Botones con relleno ascendente (`Nav`, `BookingBar`, `Footer`)** | Capa interna absoluta (`scaleY(0)` con `transform-origin: bottom` o `translateY(100%)`) que sube a `1` al hacer `:hover` en `0.5s`–`0.7s` (`EASE_OUT`). | CSS puro con pseudo-elemento o `<span class="btn-fill">` dentro del botón. |
| **5. `Magnetic` (Atracción sutil al cursor)** | En punteros finos (`(hover: hover) and (pointer: fine) and (min-width: 768px)`), desplaza el botón proporcionalmente (`strength = 0.25–0.4`) hacia el puntero y vuelve con resorte al salir. | Directiva `MagneticDirective` (`[appMagnetic]`) con `pointermove`/`pointerleave` y transición suavizada por CSS (`transform`) o `requestAnimationFrame`, respetando `prefers-reduced-motion`. |
| **6. Secuencia de entrada del `Hero`** | 1) Velo `#c9d4e4` se desvanece (`2.4s`, delay `0.25s`).<br>2) Sol sube desde `y: 150%`, `scale: 0.7`, `#e2683c` → `#f4b63f` (`2.4s`, delay `0.2s`), rayos giran (`at-spin 40s`).<br>3) Contorno del arco y foto hacen wipe `clip-path: inset(100% 0 0 0)` → `inset(0)` (`1.6s–1.8s`) + zoom foto `scale(1.3)` → `1`.<br>4) Letras del título entran letra por letra (`1.1s`, stagger `0.065s`).<br>5) Subtítulo, coords y `BookingBar` entran en `1.7s`–`1.9s`. | `@keyframes` CSS en `HomeComponent` con `animation-fill-mode: both` y delays escalonados; la barra `TideLine` usa `<svg>` + `requestAnimationFrame` interactivo al `pointermove` en el Hero. |
| **7. Parallax del `Hero` y Reloj solar del `Nav`** | Al hacer scroll: título izquierdo (`0 → -14%`), derecho (`0 → +14%`), arco (`scale 1 → 1.08`), foto (`y 0 → 12%`), sol (`y 0 → -60%`); barra de `Nav` pasa a fondo `--lime` con sombra si `scrollY > 40` y el arco solar calcula la hora entre `06:48` y `20:36`. | Servicio/listener de scroll pasivo con `requestAnimationFrame` actualizando CSS custom properties (`--hero-scroll`) y señales Angular (`signal`) redondeadas cada 5 minutos para evitar re-renders excesivos. |
| **8. `Rooms` (Mazo de postales / Tarjetas 3D)** | Pila con inclinaciones `[-2.5, 3.5, -5, 4.5, -1.5] deg`, giro 3D (`perspective: 1600px`, `transform-style: preserve-3d`, `backface-visibility: hidden`, `rotateY(180deg)` en `0.9s`), arrastre horizontal para pasar tarjeta e indicador circular activo en la lista. | Transiciones CSS 3D + `@angular/animations` (o estado reactivo con signals) para volteo frontal/trasero (amenidades, tarifa, botón "Reservar"), swipe/drag por `PointerEvent` y botones Prev/Next. |
| **9. `BookingBar` (Barra flotante de búsqueda)** | Oculta al bajar (`scroll delta > 4` con `y > 400`), reaparece al subir o si un panel está abierto; se oculta cuando el `#at-footer` entra en vista (`IntersectionObserver`). Popovers de fechas/huéspedes entran con `opacity/translateY/scale` en `0.45s`. Botón muestra spinner solar (`at-spin 1s`) mientras consulta al backend. | `@angular/animations` (`trigger('panelSlide')`, `trigger('barVisibility')`) + `IntersectionObserver` sobre el footer + signals conectados directamente al catálogo (`GET /catalog`). |
| **10. `Day` / `House` / `Tides` / `Letters`** | Acordeón expansivo (`height: 0 → auto`, `0.55s`), revelado circular de foto (`clip-path: circle(0% at 50% 0%) → circle(150%)`), subrayado pincel (`scaleX(0 → 1)`), gráfica interactiva por puntero y tarjetas inclinadas con `:hover` enderezado (`rotate(0) scale(1.02)`). | `@angular/animations` para acordeones/paneles (`animate('550ms cubic-bezier(0.16, 1, 0.3, 1)')`), CSS transitions para tarjetas/mosaicos y `IntersectionObserver` para pinceladas y revelado de SVG. |
| **11. `Footer` nocturno** | Estrellas con parpadeo (`at-twinkle`), 3 capas de olas SVG en deriva continua (`at-drift` 26 s / 18 s / 12 s) y wordmark con entrada escalonada. | `@keyframes at-twinkle` y `@keyframes at-drift` en CSS global + `RiseLines` / `ScrollRevealDirective`. |
| **12. Accesibilidad (`prefers-reduced-motion`)** | Desactiva `scroll-behavior: smooth`, animaciones y reduce duraciones a `0.01ms`. | Regla `@media (prefers-reduced-motion: reduce)` en `frontend/src/styles.css` + verificación `window.matchMedia('(prefers-reduced-motion: reduce)')` en `TideLine` y `MagneticDirective`. |

---

## 5. Assets Copiados en `frontend/public/`

* `frontend/public/favicon.svg` (isotipo solar sobre olas)
* `frontend/public/images/hero.webp`
* `frontend/public/images/pool.webp`
* `frontend/public/images/breakfast.webp`
* `frontend/public/images/detail.webp`

> **Nota para el catálogo y vistas internas:** Los módulos de recepción y administración heredarán exactamente los mismos tokens (`--lime`, `--linen`, `--ink`, `--ink-soft`, `--azul`, `--sun`, `--coral`), bordes finos (`1px` con `rgba(19, 33, 61, 0.12)`), tipografía (`Young Serif` + `Figtree` + `DM Mono` con `tabular-nums`), botones redondeados y tarjetas `.at-paper` con radios `12px–20px` para garantizar coherencia total en toda la aplicación.
