import { BadRequestException } from '@nestjs/common';
import { PaymentAmountMode } from '@prisma/client';
import type { Database } from '@/infra/db';
import { CommissionStagesService } from '@/modules/commission-stages/services/commission-stages.service';

type Row = { commissionTypeId: string | null; [key: string]: unknown };

function build(stageRows: Row[] = [], paymentRows: Row[] = []) {
  const filter = (rows: Row[]) => (args: { where: Row }) =>
    Promise.resolve(
      rows.filter(
        (row) => row.commissionTypeId === args.where.commissionTypeId,
      ),
    );
  const db = {
    commissionType: {
      findUnique: jest.fn().mockResolvedValue({ id: 'type' }),
    },
    artistCommissionType: {
      findMany: jest
        .fn()
        .mockResolvedValue([
          { commissionTypeId: 'bust' },
          { commissionTypeId: 'chibi' },
        ]),
    },
    artistStage: {
      findMany: jest.fn((args: { where: Row; distinct?: string[] }) =>
        args.distinct
          ? Promise.resolve(
              stageRows.filter((row) => row.commissionTypeId !== null),
            )
          : filter(stageRows)(args),
      ),
      deleteMany: jest.fn(),
      createMany: jest.fn(),
    },
    paymentPolicyStep: {
      findMany: jest.fn(filter(paymentRows)),
      deleteMany: jest.fn(),
      createMany: jest.fn(),
    },
    $transaction: jest.fn().mockResolvedValue([]),
  };
  return {
    db,
    service: new CommissionStagesService(db as unknown as Database),
  };
}

const stage = (key: string, commissionTypeId: string | null = null) => ({
  key,
  label: key,
  description: null,
  days: 2,
  active: true,
  commissionTypeId,
});

describe('CommissionStagesService', () => {
  it('offers the starter list until the artist saves one', async () => {
    const { service } = build();
    const plan = await service.getPlan('artist', null);
    expect(plan.isStarter).toBe(true);
    expect(plan.stages.map((item) => item.key)).toEqual([
      'sketch',
      'line-art',
      'flat-colours',
      'rendering',
    ]);
    expect(plan.payments.reduce((sum, step) => sum + step.amount, 0)).toBe(100);
    expect(plan.sharedTypeIds).toEqual(['bust', 'chibi']);
  });

  it('gives a type the shared list until it has its own', async () => {
    const { service } = build([stage('sketch')]);
    const plan = await service.getPlan('artist', 'bust');
    expect(plan.ownList).toBe(false);
    expect(plan.isStarter).toBe(false);
    expect(plan.stages.map((item) => item.key)).toEqual(['sketch']);
  });

  it("uses a type's own list and drops it from the shared ones", async () => {
    const { service } = build([stage('sketch'), stage('pose', 'bust')]);
    const plan = await service.getPlan('artist', 'bust');
    expect(plan.ownList).toBe(true);
    expect(plan.stages.map((item) => item.key)).toEqual(['pose']);
    expect(plan.sharedTypeIds).toEqual(['chibi']);
  });

  it('refuses payment steps that point at a missing stage', async () => {
    const { service } = build();
    await expect(
      service.savePlan('artist', null, {
        stages: [{ ...stage('sketch') }],
        payments: [
          { stageKey: 'colour', mode: PaymentAmountMode.PERCENT, amount: 50 },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('refuses a stage named like the delivery step', async () => {
    const { service } = build();
    await expect(
      service.savePlan('artist', null, {
        stages: [{ ...stage('delivery') }],
        payments: [],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('replaces the list in one transaction, in order', async () => {
    const { db, service } = build();
    await service.savePlan('artist', 'bust', {
      stages: [stage('sketch'), stage('lines')],
      payments: [
        { stageKey: 'delivery', mode: PaymentAmountMode.FIXED, amount: 5000 },
      ],
    });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(db.artistStage.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          key: 'sketch',
          position: 0,
          commissionTypeId: 'bust',
        }),
        expect.objectContaining({ key: 'lines', position: 1 }),
      ],
    });
  });

  describe('getTimings', () => {
    const at = (day: number) => new Date(Date.UTC(2026, 0, 1 + day));
    const withOrders = (count: number) => {
      const built = build();
      const order = {
        stages: [
          { key: 'sketch', startedAt: at(0), doneAt: at(2), skipped: false },
          { key: 'line-art', startedAt: at(2), doneAt: at(8), skipped: false },
        ],
      };
      Object.assign(built.db, {
        commission: {
          count: jest.fn().mockResolvedValue(count),
          findMany: jest.fn().mockResolvedValue(Array(count).fill(order)),
        },
      });
      return built;
    };

    it('shows nothing below five finished orders', async () => {
      const { service, db } = withOrders(3);
      const timings = await service.getTimings('artist', null);
      expect(timings).toMatchObject({ finishedOrders: 3, minimumOrders: 5 });
      expect(timings.stages).toEqual([]);
      expect(
        (db as unknown as { commission: { findMany: jest.Mock } }).commission
          .findMany,
      ).not.toHaveBeenCalled();
    });

    it('puts real days next to the days set', async () => {
      const { service } = withOrders(20);
      const timings = await service.getTimings('artist', null);
      expect(timings.lookedAt).toBe(12);
      expect(timings.stages.slice(0, 3)).toEqual([
        {
          key: 'sketch',
          label: 'Sketch',
          setDays: 3,
          actualDays: 2,
          orders: 20,
        },
        {
          key: 'line-art',
          label: 'Line art',
          setDays: 4,
          actualDays: 6,
          orders: 20,
        },
        {
          key: 'flat-colours',
          label: 'Flat colours',
          setDays: 3,
          actualDays: null,
          orders: 0,
        },
      ]);
    });
  });
});
