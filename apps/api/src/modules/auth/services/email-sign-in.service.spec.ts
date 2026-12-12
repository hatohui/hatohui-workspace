import { BadRequestException, GoneException } from '@nestjs/common';
import {
  EmailSignInService,
  hashToken,
  safeRedirectPath,
} from '@/modules/auth/services/email-sign-in.service';

const ORIGIN = 'https://art.hatohui.com';
const MINUTE = 60 * 1000;

type CreateArgs = {
  data: { email: string; tokenHash: string; redirectPath: string | null };
};
type SendArgs = { to: { email: string }[]; htmlContent: string };

function build({
  count = 1,
  record = null as Record<string, unknown> | null,
  claimed = 1,
  user = null as Record<string, unknown> | null,
} = {}) {
  const db = {
    emailSignInToken: {
      create: jest.fn<void, [CreateArgs]>(),
      findUnique: jest.fn().mockResolvedValue(record),
      updateMany: jest.fn().mockResolvedValue({ count: claimed }),
    },
    commission: {
      findUnique: jest.fn(({ where }: { where: { accessCode: string } }) =>
        where.accessCode === 'order-code'
          ? { client: { email: 'Client@Example.com' } }
          : null,
      ),
    },
    user: {
      findFirst: jest.fn().mockResolvedValue(user),
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => ({
        id: 'new-user',
        ...data,
      })),
    },
    systemParameters: {
      findMany: jest.fn().mockResolvedValue([
        { type: 'art.signin.senderemail', value: 'noreply@hatohui.com' },
        { type: 'art.signin.sendername', value: 'Art' },
      ]),
    },
  };
  const config = { get: jest.fn().mockReturnValue([ORIGIN]) };
  const email = { send: jest.fn<void, [SendArgs]>() };
  const multi = {
    set: jest.fn().mockReturnThis(),
    incr: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue([
      [null, 'OK'],
      [null, count],
    ]),
  };
  const redis = { multi: jest.fn(() => multi) };
  const identityClaim = { claimFor: jest.fn() };
  const service = new EmailSignInService(
    db as never,
    config as never,
    email as never,
    redis as never,
    identityClaim as never,
  );
  return { service, db, email, identityClaim };
}

describe('EmailSignInService.request', () => {
  it('stores only a hash and emails a link on the requesting site', async () => {
    const { service, db, email } = build();
    await service.request({
      email: ' Mira@Example.com ',
      redirectPath: '/queue/abc',
      origin: ORIGIN,
      ip: '1.1.1.1',
    });

    const data = db.emailSignInToken.create.mock.calls[0][0].data;
    expect(data.email).toBe('mira@example.com');
    expect(data.redirectPath).toBe('/queue/abc');
    const html = email.send.mock.calls[0][0].htmlContent;
    const token = /token=([\w-]+)/.exec(html)?.[1] ?? '';
    expect(html).toContain(`${ORIGIN}/auth/email?token=`);
    expect(data.tokenHash).toBe(hashToken(token));
    expect(data.tokenHash).not.toBe(token);
  });

  it("sends an order's link to that order's email", async () => {
    const { service, db, email } = build();
    await service.request({
      accessCode: 'order-code',
      origin: ORIGIN,
      ip: '1.1.1.1',
    });
    const data = db.emailSignInToken.create.mock.calls[0][0].data;
    expect(data.email).toBe('client@example.com');
    expect(data.redirectPath).toBe('/queue/order-code');
    expect(email.send.mock.calls[0][0].to).toEqual([
      { email: 'client@example.com' },
    ]);
  });

  it('sends nothing for an unknown order code', async () => {
    const { service, db, email } = build();
    await service.request({ accessCode: 'nope', origin: ORIGIN, ip: '1' });
    expect(db.emailSignInToken.create).not.toHaveBeenCalled();
    expect(email.send).not.toHaveBeenCalled();
  });

  it('refuses a site that is not allowed', async () => {
    const { service, email } = build();
    await expect(
      service.request({
        email: 'a@b.com',
        origin: 'https://evil.example',
        ip: '1.1.1.1',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(email.send).not.toHaveBeenCalled();
  });

  it('stops after too many requests', async () => {
    const { service, email } = build({ count: 99 });
    await expect(
      service.request({ email: 'a@b.com', origin: ORIGIN, ip: '1.1.1.1' }),
    ).rejects.toMatchObject({ status: 429 });
    expect(email.send).not.toHaveBeenCalled();
  });
});

describe('EmailSignInService.verify', () => {
  const fresh = {
    id: 't1',
    email: 'mira@example.com',
    redirectPath: '/queue/abc',
    usedAt: null,
    expiresAt: new Date(Date.now() + 10 * MINUTE),
  };

  it('signs in once and creates the account when there is none', async () => {
    const { service, identityClaim } = build({ record: fresh });
    const result = await service.verify('token');
    expect(result.redirectPath).toBe('/queue/abc');
    expect(result.user.email).toBe('mira@example.com');
    expect(identityClaim.claimFor).toHaveBeenCalled();
  });

  it('uses the existing account for that email', async () => {
    const user = { id: 'u1', email: 'Mira@example.com' };
    const { service, db } = build({ record: fresh, user });
    const result = await service.verify('token');
    expect(result.user).toBe(user);
    expect(db.user.create).not.toHaveBeenCalled();
  });

  it('rejects an unknown token', async () => {
    const { service } = build();
    await expect(service.verify('nope')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an expired link', async () => {
    const { service } = build({
      record: { ...fresh, expiresAt: new Date(Date.now() - MINUTE) },
    });
    await expect(service.verify('token')).rejects.toBeInstanceOf(GoneException);
  });

  it('rejects a link that was already used', async () => {
    const { service } = build({ record: { ...fresh, usedAt: new Date() } });
    await expect(service.verify('token')).rejects.toBeInstanceOf(GoneException);
  });

  it('rejects the second of two links opened at once', async () => {
    const { service, db } = build({ record: fresh, claimed: 0 });
    await expect(service.verify('token')).rejects.toBeInstanceOf(GoneException);
    expect(db.user.create).not.toHaveBeenCalled();
  });
});

describe('safeRedirectPath', () => {
  it.each([
    ['/queue/abc', '/queue/abc'],
    ['//evil.example', null],
    ['https://evil.example', null],
    ['/\\evil', null],
    [undefined, null],
  ])('%s -> %s', (input, expected) => {
    expect(safeRedirectPath(input)).toBe(expected);
  });
});
