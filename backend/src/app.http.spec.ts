import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import {
  ReservationStatus,
  Role,
  RoomStatus,
  SupplyCategory,
} from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';

describe('API Controllers HTTP Integration', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;
  let adminToken = '';
  let guestToken = '';

  const roomTypeId = '11111111-1111-4111-8111-111111111111';
  const roomId = '22222222-2222-4222-8222-222222222222';
  const reservationId = '33333333-3333-4333-8333-333333333333';
  const supplyId = '44444444-4444-4444-8444-444444444444';

  const prismaMock = {
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    $transaction: jest.fn((cb: (tx: typeof prismaMock) => unknown) =>
      cb(prismaMock),
    ),
    user: {
      findUnique: jest.fn(
        ({ where }: { where: { id?: string; email?: string } }) => {
          if (
            where.id === 'admin-1' ||
            where.email === 'admin@hotelbahia.com'
          ) {
            return Promise.resolve({
              id: 'admin-1',
              email: 'admin@hotelbahia.com',
              fullName: 'Rosa',
              role: Role.ADMINISTRADOR,
              isActive: true,
              phone: null,
              documentId: null,
              createdAt: new Date(),
            });
          }
          if (where.id === 'guest-1') {
            return Promise.resolve({
              id: 'guest-1',
              email: 'guest@hotelbahia.com',
              fullName: 'Clara',
              role: Role.HUESPED,
              isActive: true,
              phone: null,
              documentId: null,
              createdAt: new Date(),
            });
          }
          return Promise.resolve(null);
        },
      ),
      create: jest.fn().mockResolvedValue({
        id: 'guest-new',
        email: 'new@hotelbahia.com',
        fullName: 'New',
        phone: null,
        documentId: null,
        role: Role.HUESPED,
        createdAt: new Date(),
      }),
    },
    roomType: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: roomTypeId,
          name: 'Maré Estándar',
          slug: 'mare-estandar',
          description: 'Desc',
          capacity: 2,
          basePrice: '240000',
          sizeSqm: 28,
          viewDescription: 'Vista',
          tint: '#1f4fa3',
          amenities: ['Wi-Fi'],
          imageUrls: ['/images/hero.webp'],
          isActive: true,
          rooms: [
            {
              id: roomId,
              number: '101',
              floor: 1,
              status: RoomStatus.DISPONIBLE,
            },
          ],
          _count: { rooms: 1 },
        },
      ]),
      findFirst: jest.fn().mockResolvedValue({
        id: roomTypeId,
        name: 'Maré Estándar',
        slug: 'mare-estandar',
        description: 'Desc',
        capacity: 2,
        basePrice: '240000',
        sizeSqm: 28,
        viewDescription: 'Vista',
        tint: '#1f4fa3',
        amenities: ['Wi-Fi'],
        imageUrls: ['/images/hero.webp'],
        isActive: true,
        rooms: [
          {
            id: roomId,
            number: '101',
            floor: 1,
            status: RoomStatus.DISPONIBLE,
          },
        ],
      }),
      findUnique: jest.fn().mockResolvedValue({
        id: roomTypeId,
        name: 'Maré Estándar',
        slug: 'mare-estandar',
        rooms: [],
      }),
      create: jest.fn().mockResolvedValue({ id: roomTypeId, name: 'Nueva' }),
      update: jest
        .fn()
        .mockResolvedValue({ id: roomTypeId, name: 'Actualizada' }),
      delete: jest.fn().mockResolvedValue({ id: roomTypeId }),
    },
    room: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: roomId,
          number: '101',
          floor: 1,
          status: RoomStatus.DISPONIBLE,
          roomType: {
            id: roomTypeId,
            name: 'Maré Estándar',
            slug: 'mare-estandar',
            capacity: 2,
            basePrice: '240000',
            tint: '#1f4fa3',
            imageUrls: ['/images/hero.webp'],
            isActive: true,
          },
          reservations: [],
        },
      ]),
      findUnique: jest.fn().mockResolvedValue({
        id: roomId,
        number: '101',
        floor: 1,
        status: RoomStatus.DISPONIBLE,
        roomType: {
          id: roomTypeId,
          name: 'Maré Estándar',
          capacity: 2,
          basePrice: '240000',
          isActive: true,
        },
        supplies: [],
      }),
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: roomId, number: '102' }),
      update: jest
        .fn()
        .mockResolvedValue({ id: roomId, status: RoomStatus.EN_LIMPIEZA }),
      delete: jest.fn().mockResolvedValue({ id: roomId }),
      count: jest.fn().mockResolvedValue(0),
    },
    reservation: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      findUnique: jest.fn().mockResolvedValue({
        id: reservationId,
        code: 'HB-2026-TEST01',
        userId: 'guest-1',
        roomId,
        status: ReservationStatus.CONFIRMADA,
        checkInDate: new Date(Date.UTC(2027, 5, 10)),
        checkOutDate: new Date(Date.UTC(2027, 5, 12)),
        nights: 2,
        guestsCount: 2,
        baseAmount: '480000',
        highSeasonSurcharge: '96000',
        minibarTotal: '0',
        cancellationFee: '0',
        totalAmount: '576000',
        createdAt: new Date(),
        checkedInAt: null,
        checkedOutAt: null,
        specialRequests: null,
        user: {
          fullName: 'Clara',
          email: 'guest@hotelbahia.com',
          phone: null,
          documentId: null,
        },
        room: {
          id: roomId,
          number: '101',
          floor: 1,
          status: RoomStatus.DISPONIBLE,
          roomType: {
            id: roomTypeId,
            name: 'Maré Estándar',
            basePrice: '240000',
          },
        },
        consumptions: [],
      }),
      create: jest
        .fn()
        .mockResolvedValue({ id: reservationId, code: 'HB-2026-TEST01' }),
      update: jest.fn().mockResolvedValue({
        id: reservationId,
        status: ReservationStatus.EN_CURSO,
      }),
      count: jest.fn().mockResolvedValue(1),
    },
    roomSupply: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: supplyId,
          roomId,
          name: 'Agua mineral',
          category: SupplyCategory.MINIBAR,
          quantity: 2,
          minThreshold: 2,
          unitPrice: '8000',
          room: {
            id: roomId,
            number: '101',
            floor: 1,
            status: RoomStatus.DISPONIBLE,
          },
        },
      ]),
      findUnique: jest.fn().mockResolvedValue({
        id: supplyId,
        roomId,
        name: 'Agua mineral',
        category: SupplyCategory.MINIBAR,
        quantity: 2,
        minThreshold: 2,
        unitPrice: '8000',
      }),
      upsert: jest.fn().mockResolvedValue({
        id: supplyId,
        roomId,
        name: 'Agua mineral',
        category: SupplyCategory.MINIBAR,
        quantity: 5,
        minThreshold: 2,
        unitPrice: '8000',
      }),
      update: jest.fn().mockResolvedValue({
        id: supplyId,
        roomId,
        name: 'Agua mineral',
        category: SupplyCategory.MINIBAR,
        quantity: 4,
        minThreshold: 2,
        unitPrice: '8000',
      }),
    },
    minibarConsumption: {
      create: jest.fn().mockResolvedValue({
        id: 'cons-1',
        itemName: 'Agua mineral',
        quantity: 1,
        unitPrice: '8000',
        totalPrice: '8000',
      }),
    },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    jwtService = moduleRef.get(JwtService);
    adminToken = await jwtService.signAsync({
      sub: 'admin-1',
      email: 'admin@hotelbahia.com',
      role: Role.ADMINISTRADOR,
    });
    guestToken = await jwtService.signAsync({
      sub: 'guest-1',
      email: 'guest@hotelbahia.com',
      role: Role.HUESPED,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves observability and public catalog/availability endpoints', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);
    await request(app.getHttpServer()).get('/version').expect(200);
    await request(app.getHttpServer()).get('/metrics').expect(200);
    await request(app.getHttpServer()).get('/catalog').expect(200);
    await request(app.getHttpServer())
      .get(`/catalog/${roomTypeId}`)
      .expect(200);
    await request(app.getHttpServer())
      .get(
        '/availability/rooms?checkIn=2027-06-10&checkOut=2027-06-12&guests=2',
      )
      .expect(200);
  });

  it('exercises auth, inventory, calendar, reservations, supplies, reception, and analytics endpoints', async () => {
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/inventory/room-types')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/inventory/rooms')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/inventory/rooms/${roomId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: RoomStatus.EN_LIMPIEZA })
      .expect(200);

    await request(app.getHttpServer())
      .get('/availability/calendar?year=2027&month=6')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(
        `/reservations/quote?roomId=${roomId}&checkIn=2027-06-10&checkOut=2027-06-12`,
      )
      .expect(200);

    await request(app.getHttpServer())
      .get('/reservations/my')
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/reservations')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/reservations/${reservationId}`)
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/supplies/alerts')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/supplies/rooms/${roomId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/supplies/${supplyId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ quantity: 4 })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/reception/reservations/${reservationId}/check-in`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const pdfRes = await request(app.getHttpServer())
      .get(`/reception/reservations/${reservationId}/invoice-pdf`)
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    await request(app.getHttpServer())
      .get('/analytics/dashboard')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
});
