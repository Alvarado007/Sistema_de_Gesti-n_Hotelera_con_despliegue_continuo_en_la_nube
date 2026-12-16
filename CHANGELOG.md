# Changelog — Hotel Bahía

Todos los cambios notables de este proyecto se documentan en este archivo siguiendo el formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Versionado Semántico](https://semver.org/lang/es/).

## [Unreleased]

### Added
- Documentación de despliegue continuo en la nube, `CHANGELOG.md` y flujos de GitHub Actions (`ci.yml`, `release.yml`, `cd.yml`, `rollback.yml`).

## [0.3.0] - 2026-12-07

### Added
- Contenerización multi-stage sin privilegios (`backend/Dockerfile` con `USER node` y `HEALTHCHECK`, `frontend/Dockerfile` con `nginx-unprivileged` y `compose.yaml`).
- Módulos internos en Angular: Recepción (`/recepcion` con calendario mensual, check-in/out, cambio de habitación, descarga PDF y dotación/minibar) y Panel Administrativo (`/admin` con analítica gerencial y CRUD de tipos de habitación y habitaciones).

## [0.2.0] - 2026-12-07

### Added
- Aplicación Angular 20 con sistema de diseño costero ([DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)), animaciones de scroll (`IntersectionObserver`) y `@angular/animations`.
- Vistas públicas y de huésped: portada editorial con `BookingBar` flotante, catálogo filtrable (`/habitaciones`), flujo de reserva con cotización previa de temporada alta, historial (`/mis-reservas`) con política de 48 horas y autenticación (`/login`, `/registro`).
- Observabilidad en el backend: `GET /health`, `GET /version`, `GET /metrics` y logs estructurados en JSON hacia `stdout`.
- Suite de pruebas unitarias, HTTP y E2E con cobertura de ramas superior al 70% y prueba de concurrencia RF-09 (`Promise.all`).

## [0.1.0] - 2026-12-07

### Added
- Estructura inicial del monorepo (`backend/`, `frontend/`, `.github/workflows/`) y blindaje `.gitignore`.
- Esquema relacional en PostgreSQL con Prisma ORM (`User`, `RoomType`, `Room`, `Reservation`, `RoomSupply`, `MinibarConsumption`), migración inicial y datos semilla (3 categorías, 15 habitaciones, 3 roles).
- API REST en NestJS: autenticación JWT por roles (RF-08), catálogo (RF-01), inventario (RF-04), disponibilidad y calendario mensual (RF-02), reservas con bloqueo transaccional `Serializable` + `SELECT ... FOR UPDATE` (RF-03, RF-09), dotación/minibar (RF-05), recepción con PDF en `pdfkit` (RF-06) y analítica administrativa (RF-07).
