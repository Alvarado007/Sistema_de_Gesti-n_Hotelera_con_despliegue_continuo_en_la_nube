import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };
  let jwtServiceMock: {
    signAsync: jest.Mock;
  };

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };
    jwtServiceMock = {
      signAsync: jest.fn().mockResolvedValue('signed-jwt-token'),
    };
    service = new AuthService(
      prismaMock as unknown as PrismaService,
      jwtServiceMock as unknown as JwtService,
    );
  });

  it('registers a new guest user with hashed password and HUESPED role', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockImplementation(
      ({
        data,
      }: {
        data: {
          email: string;
          fullName: string;
          phone: string | null;
          documentId: string | null;
          role: Role;
          passwordHash: string;
        };
      }) =>
        Promise.resolve({
          id: 'user-1',
          email: data.email,
          fullName: data.fullName,
          phone: data.phone,
          documentId: data.documentId,
          role: data.role,
          createdAt: new Date('2026-12-07T00:00:00Z'),
        }),
    );

    const result = await service.register({
      email: 'Clara@HotelBahia.com',
      password: 'Password123!',
      fullName: 'Clara Restrepo',
      phone: '3105550103',
    });

    expect(result.accessToken).toBe('signed-jwt-token');
    expect(result.user.email).toBe('clara@hotelbahia.com');
    expect(result.user.role).toBe(Role.HUESPED);
    expect(prismaMock.user.create).toHaveBeenCalledTimes(1);
    const firstCall = prismaMock.user.create.mock.calls[0] as [
      { data: { passwordHash: string; role: Role } },
    ];
    expect(firstCall[0].data.role).toBe(Role.HUESPED);
    expect(firstCall[0].data.passwordHash).not.toBe('Password123!');
  });

  it('throws ConflictException when registering an existing email', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'existing-id' });

    await expect(
      service.register({
        email: 'existing@hotelbahia.com',
        password: 'Password123!',
        fullName: 'Usuario Existente',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in a valid active user and returns JWT', async () => {
    const passwordHash = await bcrypt.hash('BahiaDemo2026!', 10);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@hotelbahia.com',
      passwordHash,
      fullName: 'Rosa Alder',
      phone: null,
      documentId: null,
      role: Role.ADMINISTRADOR,
      isActive: true,
      createdAt: new Date('2026-12-07T00:00:00Z'),
    });

    const result = await service.login({
      email: 'admin@hotelbahia.com',
      password: 'BahiaDemo2026!',
    });

    expect(result.accessToken).toBe('signed-jwt-token');
    expect(result.user.role).toBe(Role.ADMINISTRADOR);
    expect(jwtServiceMock.signAsync).toHaveBeenCalledWith({
      sub: 'admin-1',
      email: 'admin@hotelbahia.com',
      role: Role.ADMINISTRADOR,
    });
  });

  it('throws UnauthorizedException on wrong password or inactive user', async () => {
    const passwordHash = await bcrypt.hash('CorrectPassword1!', 10);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-2',
      email: 'user@hotelbahia.com',
      passwordHash,
      fullName: 'Test',
      role: Role.HUESPED,
      isActive: true,
      createdAt: new Date(),
    });

    await expect(
      service.login({
        email: 'user@hotelbahia.com',
        password: 'WrongPassword!',
      }),
    ).rejects.toThrow(UnauthorizedException);

    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-3',
      email: 'inactive@hotelbahia.com',
      passwordHash,
      fullName: 'Inactive',
      role: Role.HUESPED,
      isActive: false,
      createdAt: new Date(),
    });

    await expect(
      service.login({
        email: 'inactive@hotelbahia.com',
        password: 'CorrectPassword1!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
