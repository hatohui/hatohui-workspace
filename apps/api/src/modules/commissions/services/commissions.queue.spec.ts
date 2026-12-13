import type { User } from '@prisma/client';
import { CommissionsService } from './commissions.service';

type Row = Record<string, unknown>;

function commission(overrides: Row): Row {
  return {
    id: 'c1',
    artistId: 'artist',
    status: 'QUEUED',
    accessCode: 'long-private-code',
    publicCode: 'PLVANE',
    passcodeHash: null,
    purgedAt: null,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    detail: {
      isHiddenInQueue: false,
      lineDoneAt: null,
      deadline: null,
      quoteSentAt: null,
      deliveredAt: null,
      commissionType: { key: 'portrait', label: 'Portrait' },
    },
    client: { email: 'mira@example.com' },
    resultAssets: [],
    progress: [],
    ...overrides,
  };
}

function serviceWith(rows: Row[]) {
  const findMany = jest.fn((args: { where: { status?: { in: string[] } } }) =>
    Promise.resolve(
      rows.filter(
        (row) =>
          !args.where.status ||
          args.where.status.in.includes(row.status as string),
      ),
    ),
  );
  const db = { commission: { findMany } };
  const service = new (
    CommissionsService as unknown as new (
      ...args: unknown[]
    ) => CommissionsService
  )(db, {}, {}, {}, {}, {}, {}, {}, {}, {});
  return { service, findMany };
}

describe('CommissionsService queue', () => {
  it('shows the public code and never the private access code', async () => {
    const { service } = serviceWith([commission({})]);
    const { items } = await service.queue('artist');
    expect(items[0].publicCode).toBe('PLVANE');
    expect(JSON.stringify(items)).not.toContain('long-private-code');
  });

  it('counts progress from queued to colour', async () => {
    const { service } = serviceWith([
      commission({
        id: 'a',
        status: 'ONGOING',
        detail: { lineDoneAt: new Date() },
      }),
      commission({ id: 'b', status: 'CONFIRMED' }),
      commission({ id: 'c', status: 'SKETCH' }),
      commission({ id: 'd', status: 'QUEUED' }),
    ]);
    const { items } = await service.queue('artist');
    expect(items.map((item) => item.progressStep)).toEqual([4, 3, 2, 1]);
    expect(items[0].progressStepCount).toBe(5);
  });
});

describe('CommissionsService mine', () => {
  const user = { id: 'u1', email: 'mira@example.com' } as User;

  it('finds orders by the signed-in account or its email only', async () => {
    const { service, findMany } = serviceWith([]);
    await service.mine(user, 'artist');
    const where = (findMany.mock.calls[0] as unknown as [{ where: Row }])[0]
      .where;
    expect(where.artistId).toBe('artist');
    expect(where.client).toEqual({
      OR: [
        { userId: 'u1' },
        { email: { equals: 'mira@example.com', mode: 'insensitive' } },
      ],
    });
  });

  it('sorts orders into waiting, active and delivered', async () => {
    const { service } = serviceWith([
      commission({ id: 'w', status: 'PENDING' }),
      commission({ id: 'a', status: 'SKETCH' }),
      commission({ id: 'd', status: 'COMPLETED' }),
    ]);
    const mine = await service.mine(user, 'artist');
    expect(mine.email).toBe('mira@example.com');
    expect(mine.waiting.map((order) => order.id)).toEqual(['w']);
    expect(mine.active.map((order) => order.id)).toEqual(['a']);
    expect(mine.delivered.map((order) => order.id)).toEqual(['d']);
    expect(mine.active[0].queue?.position).toBe(1);
  });
});
