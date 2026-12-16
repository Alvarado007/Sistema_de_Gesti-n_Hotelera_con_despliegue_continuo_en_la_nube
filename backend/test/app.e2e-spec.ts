import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Hotel Bahía API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  let guestToken = '';
  let receptionToken = '';
  let adminToken = '';
  let targetRoomId = '';
  let maintenanceRoomId = '';
  let createdReservationId = '';
  let minibarSupplyId = '';

  const demoPassword = process.env.SEED_DEMO_PASSWORD || 'BahiaDemo2026!';

  const futureIsoDate = (daysAhead: number): string => {
    const now = new Date();
    const target = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + daysAhead,
      ),
    );
    return target.toISOString().slice(0, 10);
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('exposes /health, /version, and /metrics', async () => {
    const healthRes = await request(app.getHttpServer())
      .get('/health')
      .expect(200);
    expect(healthRes.body).toMatchObject({ status: 'ok', database: 'up' });

    const versionRes = await request(app.getHttpServer())
      .get('/version')
      .expect(200);
    expect(versionRes.body).toHaveProperty('version');
    expect(versionRes.body).toHaveProperty('commit');

    const metricsRes = await request(app.getHttpServer())
      .get('/metrics')
      .expect(200);
    expect(metricsRes.body).toHaveProperty('uptimeSeconds');
    expect(metricsRes.body).toHaveProperty('http');
  });

  it('authenticates seeded users and enforces role-based access (RF-08)', async () => {
    const loginGuest = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'huesped@hotelbahia.com', password: demoPassword })
      .expect(200);
    guestToken = (loginGuest.body as { accessToken: string }).accessToken;

    const loginReception = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'recepcion@hotelbahia.com', password: demoPassword })
      .expect(200);
    receptionToken = (loginReception.body as { accessToken: string })
      .accessToken;

    const loginAdmin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@hotelbahia.com', password: demoPassword })
      .expect(200);
    adminToken = (loginAdmin.body as { accessToken: string }).accessToken;

    // Guest cannot access admin analytics or inventory
    await request(app.getHttpServer())
      .get('/analytics/dashboard')
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(403);

    // Unauthenticated cannot create reservation
    await request(app.getHttpServer())
      .post('/reservations')
      .send({})
      .expect(401);

    // Register a new guest user
    const uniqueEmail = `e2e.guest.${Date.now()}@hotelbahia.com`;
    const regRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: uniqueEmail,
        password: 'GuestPassword123!',
        fullName: 'Huésped E2E',
      })
      .expect(201);
    expect((regRes.body as { user: { role: Role } }).user.role).toBe(
      Role.HUESPED,
    );
  });

  it('serves public catalog and excludes EN_MANTENIMIENTO rooms (RF-01, RF-04)', async () => {
    const catalogRes = await request(app.getHttpServer())
      .get('/catalog')
      .query({ guests: 2 })
      .expect(200);

    const catalog = catalogRes.body as Array<{
      slug: string;
      availableRooms: Array<{ id: string; number: string; status: string }>;
    }>;
    expect(catalog.length).toBeGreaterThanOrEqual(3);

    const allReturnedRooms = catalog.flatMap((rt) => rt.availableRooms);
    expect(
      allReturnedRooms.some((room) => room.status === 'EN_MANTENIMIENTO'),
    ).toBe(false);

    targetRoomId = allReturnedRooms[0].id;

    const maintRoom = await prisma.room.findFirst({
      where: { status: 'EN_MANTENIMIENTO' },
    });
    if (maintRoom) {
      maintenanceRoomId = maintRoom.id;
      await request(app.getHttpServer())
        .post('/reservations')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({
          roomId: maintenanceRoomId,
          checkIn: futureIsoDate(20),
          checkOut: futureIsoDate(22),
          guestsCount: 2,
        })
        .expect(400);
    }
  });

  it('guarantees only 1 of 2 simultaneous reservation requests succeeds (RF-09 concurrency)', async () => {
    const checkIn = futureIsoDate(30);
    const checkOut = futureIsoDate(33);

    const payload = {
      roomId: targetRoomId,
      checkIn,
      checkOut,
      guestsCount: 2,
      specialRequests: 'Prueba de concurrencia E2E',
    };

    const [first, second] = await Promise.all([
      request(app.getHttpServer())
        .post('/reservations')
        .set('Authorization', `Bearer ${guestToken}`)
        .send(payload),
      request(app.getHttpServer())
        .post('/reservations')
        .set('Authorization', `Bearer ${guestToken}`)
        .send(payload),
    ]);

    const statuses = [first.status, second.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const winner = first.status === 201 ? first : second;
    createdReservationId = (winner.body as { id: string }).id;
  });

  it('completes reception lifecycle: check-in, minibar charge, PDF invoice, check-out, and analytics (RF-05, RF-06, RF-07)', async () => {
    // Check-in
    await request(app.getHttpServer())
      .post(`/reception/reservations/${createdReservationId}/check-in`)
      .set('Authorization', `Bearer ${receptionToken}`)
      .expect(200);

    // Find a minibar supply for targetRoomId
    const suppliesRes = await request(app.getHttpServer())
      .get(`/supplies/rooms/${targetRoomId}`)
      .set('Authorization', `Bearer ${receptionToken}`)
      .expect(200);

    const items = (
      suppliesRes.body as {
        items: Array<{ id: string; category: string }>;
      }
    ).items;
    const minibarItem = items.find((i) => i.category === 'MINIBAR');
    expect(minibarItem).toBeDefined();
    minibarSupplyId = minibarItem!.id;

    // Charge minibar consumption
    await request(app.getHttpServer())
      .post('/supplies/consumptions')
      .set('Authorization', `Bearer ${receptionToken}`)
      .send({
        reservationId: createdReservationId,
        roomSupplyId: minibarSupplyId,
        quantity: 1,
      })
      .expect(201);

    // Download invoice PDF
    const pdfRes = await request(app.getHttpServer())
      .get(`/reception/reservations/${createdReservationId}/invoice-pdf`)
      .set('Authorization', `Bearer ${receptionToken}`)
      .expect(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(
      Buffer.isBuffer(pdfRes.body) &&
        pdfRes.body.subarray(0, 5).toString('utf8') === '%PDF-',
    ).toBe(true);

    // Check-out
    await request(app.getHttpServer())
      .post(`/reception/reservations/${createdReservationId}/check-out`)
      .set('Authorization', `Bearer ${receptionToken}`)
      .expect(200);

    // Admin analytics dashboard
    const dashboardRes = await request(app.getHttpServer())
      .get('/analytics/dashboard')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(dashboardRes.body).toHaveProperty('summary');
    expect(dashboardRes.body).toHaveProperty('dailyOccupancy');
    expect(dashboardRes.body).toHaveProperty('monthlyRevenue');
  });
});
