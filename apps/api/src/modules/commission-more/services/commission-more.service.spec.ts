import { ConflictException } from '@nestjs/common';
import { CommissionMoreService } from './commission-more.service';

const ORDER = {
  id: 'c1',
  artistId: 'artist',
  publicCode: 'PLVANE',
  client: { name: 'Mira', email: 'mira@example.com' },
};

interface Setup {
  limit?: string | null;
  waiting?: number;
  order?: typeof ORDER | null;
  open?: Record<string, unknown> | null;
}

function setup({
  limit = null,
  waiting = 0,
  order = ORDER,
  open = null,
}: Setup = {}) {
  const created = {
    id: 'm1',
    commissionId: 'c1',
    message: 'Two more',
    handledAt: null,
    createdAt: new Date('2026-12-16T00:00:00Z'),
  };
  const db = {
    systemParameters: {
      findUnique: jest.fn(() =>
        Promise.resolve(limit === null ? null : { value: limit }),
      ),
    },
    commission: {
      count: jest.fn(() => Promise.resolve(waiting)),
      findFirst: jest.fn(() => Promise.resolve(order)),
      findUnique: jest.fn(() => Promise.resolve(order)),
    },
    client: {
      findUnique: jest.fn(() => Promise.resolve({ id: 'client' })),
    },
    commissionMoreRequest: {
      findFirst: jest.fn(() => Promise.resolve(open)),
      create: jest.fn(() => Promise.resolve(created)),
    },
    user: { findUnique: jest.fn(() => Promise.resolve(null)) },
  };
  const email = { sendTemplateEmail: jest.fn() };
  const userSettings = { get: jest.fn(() => Promise.resolve(null)) };
  const identity = { emailOnFile: jest.fn(() => Promise.resolve(undefined)) };
  const service = new (
    CommissionMoreService as unknown as new (
      ...args: unknown[]
    ) => CommissionMoreService
  )(db, email, userSettings, identity);
  return { service, db };
}

describe('CommissionMoreService', () => {
  it('lets a client send while under three waiting requests', async () => {
    const { service } = setup({ waiting: 2 });
    await expect(
      service.assertUnderLimit('artist', 'client'),
    ).resolves.toBeUndefined();
  });

  it('refuses the fourth with a code the form can read', async () => {
    const { service } = setup({ waiting: 3 });
    const error = await service
      .assertUnderLimit('artist', 'client')
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toMatchObject({
      code: 'UNCONFIRMED_LIMIT',
      limit: 3,
    });
  });

  it('reads the limit from the system parameter', async () => {
    const { service } = setup({ limit: '5', waiting: 4 });
    await expect(
      service.assertUnderLimit('artist', 'client'),
    ).resolves.toBeUndefined();
  });

  it('keeps one open request per order', async () => {
    const open = {
      id: 'm0',
      commissionId: 'c1',
      message: null,
      handledAt: null,
      createdAt: new Date('2026-12-15T00:00:00Z'),
    };
    const { service, db } = setup({ open });
    const request = await service.requestByCode('code', {});
    expect(request.id).toBe('m0');
    expect(db.commissionMoreRequest.create).not.toHaveBeenCalled();
  });

  it('answers the same whether or not the email has orders', async () => {
    const { service, db } = setup({ order: null });
    await expect(
      service.requestFromForm(
        { artistId: 'artist', clientEmail: 'who@example.com' },
        null,
      ),
    ).resolves.toEqual({ sent: true });
    expect(db.commissionMoreRequest.create).not.toHaveBeenCalled();
  });
});
