import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole, UserStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const findFirst = jest.fn();
  const strategy = new JwtStrategy(
    new ConfigService({ jwt: { secret: 'test-only' } }),
    { user: { findFirst } } as unknown as PrismaService,
  );
  const payload = {
    sub: 'user',
    sessionId: 'session',
    type: 'access' as const,
    email: 'test@example.com',
    role: Object.values(UserRole)[0],
  };

  beforeEach(() => {
    findFirst.mockReset();
  });

  it('checks ownership, expiration and revocation in one user query', async () => {
    findFirst.mockResolvedValue({ id: payload.sub, status: UserStatus.ACTIVE });
    await expect(strategy.validate(payload)).resolves.toMatchObject({
      sessionId: 'session',
    });
    expect(findFirst).toHaveBeenCalledTimes(1);
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        id: 'user',
        deletedAt: null,
        sessions: {
          some: {
            id: 'session',
            revokedAt: null,
            expiresAt: { gt: expect.any(Date) as unknown },
          },
        },
      },
    });
  });

  it('rejects missing session IDs before querying', async () => {
    await expect(
      strategy.validate({ ...payload, sessionId: '' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(findFirst).not.toHaveBeenCalled();
  });

  it.each([null, { status: UserStatus.SUSPENDED }])(
    'rejects unavailable accounts or sessions',
    async (user) => {
      findFirst.mockResolvedValue(user);
      await expect(strategy.validate(payload)).rejects.toThrow(
        UnauthorizedException,
      );
    },
  );
});
