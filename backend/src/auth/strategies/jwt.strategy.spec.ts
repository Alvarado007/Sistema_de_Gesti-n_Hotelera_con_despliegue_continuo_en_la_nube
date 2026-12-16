import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtStrategy, resolveJwtSecret } from './jwt.strategy';

describe('JwtStrategy & resolveJwtSecret', () => {
  it('resolves configured JWT_SECRET or throws in production if missing', () => {
    const withSecret = {
      get: jest.fn((k: string) =>
        k === 'JWT_SECRET' ? 'super-secret' : 'production',
      ),
    } as unknown as ConfigService;
    expect(resolveJwtSecret(withSecret)).toBe('super-secret');

    const prodMissing = {
      get: jest.fn((k: string) =>
        k === 'NODE_ENV' ? 'production' : undefined,
      ),
    } as unknown as ConfigService;
    expect(() => resolveJwtSecret(prodMissing)).toThrow();

    const devMissing = {
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;
    expect(resolveJwtSecret(devMissing)).toBe('dev-only-jwt-secret-change-me');
  });

  it('validates active user and rejects missing or inactive user', async () => {
    const prismaMock = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'u1',
          email: 'a@b.com',
          fullName: 'Ana',
          role: Role.HUESPED,
          isActive: true,
        }),
      },
    };
    const configMock = {
      get: jest.fn().mockReturnValue('test-secret'),
    } as unknown as ConfigService;

    const strategy = new JwtStrategy(
      configMock,
      prismaMock as unknown as PrismaService,
    );

    const validated = await strategy.validate({
      sub: 'u1',
      email: 'a@b.com',
      role: Role.HUESPED,
    });
    expect(validated.id).toBe('u1');

    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    await expect(
      strategy.validate({ sub: 'u2', email: 'x@y.com', role: Role.HUESPED }),
    ).rejects.toThrow(UnauthorizedException);

    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'u3',
      isActive: false,
    });
    await expect(
      strategy.validate({ sub: 'u3', email: 'z@y.com', role: Role.HUESPED }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
