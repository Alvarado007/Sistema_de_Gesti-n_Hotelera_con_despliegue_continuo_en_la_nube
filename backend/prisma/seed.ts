import { PrismaClient, Role, RoomStatus, SupplyCategory } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const DEFAULT_SUPPLY_TEMPLATE: Array<{
  name: string;
  category: SupplyCategory;
  quantity: number;
  minThreshold: number;
  unitPrice: number;
}> = [
  {
    name: 'Toalla de baño',
    category: SupplyCategory.TOALLA,
    quantity: 4,
    minThreshold: 2,
    unitPrice: 0,
  },
  {
    name: 'Toalla de piscina',
    category: SupplyCategory.TOALLA,
    quantity: 2,
    minThreshold: 1,
    unitPrice: 0,
  },
  {
    name: 'Kit de aseo artesanal',
    category: SupplyCategory.KIT_ASEO,
    quantity: 3,
    minThreshold: 1,
    unitPrice: 0,
  },
  {
    name: 'Agua mineral con gas 500ml',
    category: SupplyCategory.MINIBAR,
    quantity: 4,
    minThreshold: 2,
    unitPrice: 8000,
  },
  {
    name: 'Jugo natural de maracuyá',
    category: SupplyCategory.MINIBAR,
    quantity: 3,
    minThreshold: 1,
    unitPrice: 12000,
  },
  {
    name: 'Vino verde portugués 375ml',
    category: SupplyCategory.MINIBAR,
    quantity: 2,
    minThreshold: 1,
    unitPrice: 48000,
  },
  {
    name: 'Mix de frutos secos y sal marina',
    category: SupplyCategory.MINIBAR,
    quantity: 3,
    minThreshold: 1,
    unitPrice: 15000,
  },
];

async function main() {
  const demoPassword = process.env.SEED_DEMO_PASSWORD || 'BahiaDemo2026!';
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  // 1. Usuarios de prueba para los 3 roles
  const users = [
    {
      email: 'admin@hotelbahia.com',
      fullName: 'Rosa Alder (Administradora)',
      phone: '+57 310 555 0101',
      documentId: 'CC-1001001001',
      role: Role.ADMINISTRADOR,
    },
    {
      email: 'recepcion@hotelbahia.com',
      fullName: 'Tomás Méndez (Recepción)',
      phone: '+57 310 555 0102',
      documentId: 'CC-1001001002',
      role: Role.RECEPCIONISTA,
    },
    {
      email: 'huesped@hotelbahia.com',
      fullName: 'Clara Restrepo (Huésped)',
      phone: '+57 310 555 0103',
      documentId: 'CC-1001001003',
      role: Role.HUESPED,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        fullName: user.fullName,
        phone: user.phone,
        documentId: user.documentId,
        role: user.role,
        isActive: true,
      },
      create: {
        email: user.email,
        passwordHash,
        fullName: user.fullName,
        phone: user.phone,
        documentId: user.documentId,
        role: user.role,
      },
    });
  }

  // 2. Tres tipos de habitación con imágenes del template y amenidades
  const roomTypesData = [
    {
      name: 'Maré Estándar',
      slug: 'mare-estandar',
      description:
        'Habitación encalada con ventanal en arco hacia la bahía, ropa de cama en lino natural y baño artesanal en azulejo azul.',
      capacity: 2,
      basePrice: 240000,
      sizeSqm: 28,
      viewDescription: 'Ventanal arqueado hacia el jardín costero',
      tint: '#1f4fa3',
      amenities: [
        'Cama Queen en lino natural',
        'Aire acondicionado silencioso',
        'Wi-Fi de alta velocidad',
        'Minibar artesanal',
        'Desayuno hasta el mediodía',
      ],
      imageUrls: ['/images/hero.webp', '/images/detail.webp'],
    },
    {
      name: 'Nortada Terraza',
      slug: 'nortada-terraza',
      description:
        'Estancia luminosa con terraza privada frente a la piscina de piedra, pensada para disfrutar la brisa marina de la tarde.',
      capacity: 3,
      basePrice: 340000,
      sizeSqm: 38,
      viewDescription: 'Terraza privada sobre la piscina',
      tint: '#e0a128',
      amenities: [
        'Cama King + sofá cama',
        'Terraza privada con hamaca',
        'Aire acondicionado y ventilador',
        'Wi-Fi de alta velocidad',
        'Minibar artesanal y cafetera',
        'Desayuno incluido',
      ],
      imageUrls: ['/images/pool.webp', '/images/breakfast.webp'],
    },
    {
      name: 'Farol Suite',
      slug: 'farol-suite',
      description:
        'Nuestra suite superior en la planta alta con doble balcón panorámico al océano, sala de estar y tina profunda en azulejo.',
      capacity: 4,
      basePrice: 460000,
      sizeSqm: 52,
      viewDescription: 'Doble balcón panorámico frente al mar',
      tint: '#c2552e',
      amenities: [
        'Cama King + 2 camas auxiliares',
        'Doble balcón vista panorámica',
        'Tina profunda en azulejo',
        'Sala de estar independiente',
        'Minibar premium y cava',
        'Desayuno en habitación incluido',
      ],
      imageUrls: ['/images/hero.webp', '/images/pool.webp', '/images/detail.webp'],
    },
  ];

  const createdRoomTypes = new Map<string, string>();
  for (const rt of roomTypesData) {
    const record = await prisma.roomType.upsert({
      where: { slug: rt.slug },
      update: {
        name: rt.name,
        description: rt.description,
        capacity: rt.capacity,
        basePrice: rt.basePrice,
        sizeSqm: rt.sizeSqm,
        viewDescription: rt.viewDescription,
        tint: rt.tint,
        amenities: rt.amenities,
        imageUrls: rt.imageUrls,
        isActive: true,
      },
      create: rt,
    });
    createdRoomTypes.set(rt.slug, record.id);
  }

  // 3. Quince habitaciones distribuidas entre los 3 tipos
  const roomsData: Array<{
    number: string;
    floor: number;
    slug: string;
    status: RoomStatus;
  }> = [
    // 6 habitaciones Maré Estándar (Piso 1)
    { number: '101', floor: 1, slug: 'mare-estandar', status: RoomStatus.DISPONIBLE },
    { number: '102', floor: 1, slug: 'mare-estandar', status: RoomStatus.DISPONIBLE },
    { number: '103', floor: 1, slug: 'mare-estandar', status: RoomStatus.DISPONIBLE },
    { number: '104', floor: 1, slug: 'mare-estandar', status: RoomStatus.DISPONIBLE },
    { number: '105', floor: 1, slug: 'mare-estandar', status: RoomStatus.EN_LIMPIEZA },
    { number: '106', floor: 1, slug: 'mare-estandar', status: RoomStatus.DISPONIBLE },
    // 5 habitaciones Nortada Terraza (Piso 2)
    { number: '201', floor: 2, slug: 'nortada-terraza', status: RoomStatus.DISPONIBLE },
    { number: '202', floor: 2, slug: 'nortada-terraza', status: RoomStatus.DISPONIBLE },
    { number: '203', floor: 2, slug: 'nortada-terraza', status: RoomStatus.DISPONIBLE },
    { number: '204', floor: 2, slug: 'nortada-terraza', status: RoomStatus.DISPONIBLE },
    { number: '205', floor: 2, slug: 'nortada-terraza', status: RoomStatus.EN_MANTENIMIENTO },
    // 4 habitaciones Farol Suite (Piso 3)
    { number: '301', floor: 3, slug: 'farol-suite', status: RoomStatus.DISPONIBLE },
    { number: '302', floor: 3, slug: 'farol-suite', status: RoomStatus.DISPONIBLE },
    { number: '303', floor: 3, slug: 'farol-suite', status: RoomStatus.DISPONIBLE },
    { number: '304', floor: 3, slug: 'farol-suite', status: RoomStatus.DISPONIBLE },
  ];

  for (const r of roomsData) {
    const roomTypeId = createdRoomTypes.get(r.slug);
    if (!roomTypeId) continue;

    const room = await prisma.room.upsert({
      where: { number: r.number },
      update: {
        floor: r.floor,
        roomTypeId,
        status: r.status,
      },
      create: {
        number: r.number,
        floor: r.floor,
        roomTypeId,
        status: r.status,
      },
    });

    // 4. Dotación inicial por habitación
    for (const supply of DEFAULT_SUPPLY_TEMPLATE) {
      await prisma.roomSupply.upsert({
        where: {
          roomId_name: {
            roomId: room.id,
            name: supply.name,
          },
        },
        update: {},
        create: {
          roomId: room.id,
          name: supply.name,
          category: supply.category,
          quantity: supply.quantity,
          minThreshold: supply.minThreshold,
          unitPrice: supply.unitPrice,
        },
      });
    }
  }

  console.log(
    JSON.stringify({
      event: 'seed_completed',
      roomTypes: roomTypesData.length,
      rooms: roomsData.length,
      users: users.length,
    }),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
