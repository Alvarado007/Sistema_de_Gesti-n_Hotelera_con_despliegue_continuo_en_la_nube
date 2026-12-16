# Sistema de Gestión Hotelera — Hotel Bahía

Aplicación web integral para la gestión operativa y reservas en línea del **Hotel Bahía**, desarrollada para el curso **Desarrollo de Software II** (Universidad del Valle — Sede Tuluá) con arquitectura moderna, pruebas automatizadas, contenerización Docker y despliegue continuo en Google Cloud.

---

## Arquitectura del Sistema

* **Backend:** Node.js 20 + NestJS 11 + TypeScript + PostgreSQL + Prisma ORM.
* **Frontend:** Angular 20 (Standalone Components + Lazy Loading) + Tailwind CSS v4 + `@angular/animations` (sistema visual documentado en [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)).
* **Infraestructura en Google Cloud:**
  * **API:** Google Cloud Run (`min-instances=0`, puerto dinámico `PORT`, imagen inmutable publicada en GHCR y consumida vía repositorio remoto proxy en Artifact Registry).
  * **Base de datos:** Google Cloud SQL para PostgreSQL (Edición Enterprise Sandbox/Dev `db-f1-micro`).
  * **Frontend:** Firebase Hosting con HTTPS y reescritura SPA (`firebase.json`).
  * **Seguridad y CI/CD:** Workload Identity Federation (sin llaves JSON estáticas) + Google Secret Manager (`DATABASE_URL`, `JWT_SECRET`).

### URLs Públicas (Producción)

* **Aplicación Web (Firebase Hosting):** https://hotel-bahia-univalle-2026.web.app
* **API Backend (Cloud Run):** https://hotel-bahia-api-knmi6xs4xq-uc.a.run.app
* **Observabilidad en vivo:** [Health](https://hotel-bahia-api-knmi6xs4xq-uc.a.run.app/health) · [Version](https://hotel-bahia-api-knmi6xs4xq-uc.a.run.app/version) · [Metrics](https://hotel-bahia-api-knmi6xs4xq-uc.a.run.app/metrics)

---

## Requerimientos Funcionales Implementados

| Código | Módulo | Descripción |
| :--- | :--- | :--- |
| **RF-01** | Catálogo Público | Filtros por fechas, huéspedes, tipo de habitación y rango de precio (`GET /catalog`). |
| **RF-02** | Disponibilidad | Consulta de habitaciones libres por fechas y calendario mensual de ocupación (`GET /availability/*`). |
| **RF-03** | Reservas | Validación de capacidad y solapamiento, recargo de temporada alta, código único `HB-YYYY-XXXXXX`, máquina de estados y cancelación gratuita `>= 48h` (`/reservations`). |
| **RF-04** | Inventario | CRUD de tipos de habitación y habitaciones; exclusión estricta de habitaciones `EN_MANTENIMIENTO` (`/inventory/*`). |
| **RF-05** | Dotación y Minibar | Existencias por habitación, alertas de stock bajo y cargo automático de minibar a reservas `EN_CURSO` (`/supplies/*`). |
| **RF-06** | Recepción y PDF | Check-in, Check-out, cambio de habitación y generación al vuelo de cuenta detallada en PDF con `pdfkit` (`/reception/*`). |
| **RF-07** | Panel Administrativo | Ocupación diaria, ingresos acumulados por mes y reservas por estado (`/analytics/dashboard`). |
| **RF-08** | Seguridad JWT | Registro, inicio de sesión con `bcrypt` y control de acceso por roles (`HUESPED`, `RECEPCIONISTA`, `ADMINISTRADOR`). |
| **RF-09** | Concurrencia | Transacciones `Serializable` con bloqueo pesimista `SELECT ... FOR UPDATE` garantizando `201` vs `409 Conflict` ante reservas simultáneas. |

---

## Ejecución Local

### Opción 1: Con Docker Compose (recomendado)

```bash
# 1. Construir y levantar PostgreSQL, API y Frontend
docker compose up --build -d

# 2. Aplicar migraciones y cargar datos semilla (3 categorías, 15 habitaciones, 3 roles demo)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/hotel_bahia?schema=public" npm --prefix backend run prisma:migrate:deploy
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/hotel_bahia?schema=public" npm --prefix backend run prisma:seed

# 3. Verificar salud y usuario sin privilegios
curl -s http://localhost:3000/health
docker compose exec api whoami
```

* **Frontend:** `http://localhost:4200`
* **API:** `http://localhost:3000`
* **Detener servicios:** `docker compose down`

### Opción 2: Desarrollo local sin contenedores

```bash
# Backend
cp backend/.env.example backend/.env
npm --prefix backend install
npm --prefix backend run prisma:generate
npm --prefix backend run start:dev

# Frontend
npm --prefix frontend install
npm --prefix frontend start
```

### Credenciales de Prueba (Seed)

> Contraseña configurable vía `SEED_DEMO_PASSWORD` (por defecto en desarrollo: `BahiaDemo2026!`).

| Rol | Correo |
| :--- | :--- |
| `ADMINISTRADOR` | `admin@hotelbahia.com` |
| `RECEPCIONISTA` | `recepcion@hotelbahia.com` |
| `HUESPED` | `huesped@hotelbahia.com` |

---

## Pruebas, Linter y Cobertura

```bash
# Backend: compilación, ESLint y pruebas unitarias + cobertura (umbral branches >= 70%)
npm --prefix backend run build
npm --prefix backend run lint
npm --prefix backend run test:cov

# Backend: pruebas E2E y concurrencia RF-09 (requiere PostgreSQL activo con seed)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/hotel_bahia?schema=public" npm --prefix backend run test:e2e

# Frontend: ESLint y build de producción
npm --prefix frontend run lint
npm --prefix frontend run build -- --configuration=production
```

---

## Flujos CI/CD y Entrega de Versiones

* [ci.yml](.github/workflows/ci.yml): ejecuta en paralelo ESLint, pruebas unitarias (`branches >= 70%`) y E2E con servicio PostgreSQL para el backend, junto con ESLint y build de producción para el frontend.
* [release.yml](.github/workflows/release.yml): al publicar un tag SemVer (`v*`, ej. `git tag -a v1.0.0 -m "Release v1.0.0" && git push origin v1.0.0`), empaqueta los artefactos en `.zip`, genera `SHA256SUMS.txt` y crea el GitHub Release con notas automáticas.
* [cd.yml](.github/workflows/cd.yml): en cada merge a `main`, publica la imagen Docker del backend en GHCR con etiqueta inmutable (`sha-<commit>` o tag SemVer, nunca `latest`), aplica migraciones seguras en Cloud SQL, despliega en Cloud Run vía Artifact Registry (proxy a GHCR), despliega el frontend en Firebase Hosting y ejecuta smoke tests (`/health`, `/version`).
* [rollback.yml](.github/workflows/rollback.yml): permite revertir manualmente el servicio de Cloud Run a una etiqueta inmutable anterior (`workflow_dispatch`) verificando `/health` y `/version`.

---

## Declaración Explícita de Uso de Inteligencia Artificial

En cumplimiento con los lineamientos académicos del curso, se declara que se utilizó asistencia de Inteligencia Artificial (**Google Antigravity / Gemini**) durante el desarrollo de este proyecto para:
1. Extracción y documentación del sistema de diseño visual en [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) a partir del template de referencia.
2. Generación guiada de módulos NestJS, esquema Prisma, componentes Angular, pruebas unitarias/E2E, Dockerfiles multi-stage y flujos de GitHub Actions.
3. Redacción de guías operativas paso a paso para el despliegue en Google Cloud y Firebase Hosting.

Todo el código, configuraciones, pruebas automatizadas y despliegues fueron revisados, validados y ejecutados por el equipo desarrollador, garantizando la ausencia de secretos en el repositorio y el cumplimiento integral de los requisitos funcionales y de calidad.