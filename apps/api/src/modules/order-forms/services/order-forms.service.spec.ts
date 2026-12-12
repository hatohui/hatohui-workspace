import { NotFoundException } from '@nestjs/common';
import { OrderFormsService } from '@/modules/order-forms/services/order-forms.service';
import type { Database } from '@/infra/db';
import type { CommissionPricingService } from '@/modules/commission-pricing/services/commission-pricing.service';

type CreateArgs = {
  data: {
    commissionTypeId: string | null;
    status: string;
    version: number;
    fields: { create: { kind: string; systemKey: string | null }[] };
  };
};

function build({ existing = 0, artist = true } = {}) {
  const create = jest.fn<void, [CreateArgs]>();
  const tx = {
    $executeRaw: jest.fn(),
    orderForm: {
      count: jest.fn().mockResolvedValue(existing),
      create,
    },
  };
  const db = {
    orderForm: { count: jest.fn().mockResolvedValue(existing) },
    user: {
      findUnique: jest.fn().mockResolvedValue(artist ? { id: 'artist' } : null),
    },
    $transaction: jest.fn((run: (client: typeof tx) => Promise<void>) =>
      run(tx),
    ),
  };
  const pricing = {
    getActive: jest.fn().mockResolvedValue({
      options: [
        {
          label: 'Flat',
          commissionTypeId: 'icon',
          priceMode: 'FIXED',
          minPrice: 3000,
          maxPrice: null,
        },
        {
          label: 'Render',
          commissionTypeId: 'icon',
          priceMode: 'FIXED',
          minPrice: 5000,
          maxPrice: null,
        },
        {
          label: 'Full',
          commissionTypeId: 'fullbody',
          priceMode: 'FIXED',
          minPrice: 9000,
          maxPrice: null,
        },
      ],
      addons: [],
      rushFee: null,
      privateFee: null,
      galleryPostDefault: true,
      currency: 'USD',
    }),
  };
  const service = new OrderFormsService(
    db as unknown as Database,
    pricing as unknown as CommissionPricingService,
  );
  return { service, create };
}

describe('OrderFormsService.ensureMigrated', () => {
  it('publishes the default form and one form per priced type', async () => {
    const { service, create } = build();
    await service.ensureMigrated('artist');

    const scopes = create.mock.calls.map(
      ([args]) => args.data.commissionTypeId,
    );
    expect(scopes).toEqual([null, 'icon', 'fullbody']);
    for (const [args] of create.mock.calls) {
      expect(args.data).toEqual(
        expect.objectContaining({ status: 'PUBLISHED', version: 1 }),
      );
    }
    const icon = create.mock.calls[1][0].data.fields.create;
    expect(icon[0].kind).toBe('SINGLE_CHOICE');
  });

  it('leaves an artist who already has forms alone', async () => {
    const { service, create } = build({ existing: 2 });
    await service.ensureMigrated('artist');
    expect(create).not.toHaveBeenCalled();
  });

  it("won't make forms for someone who doesn't exist", async () => {
    const { service } = build({ artist: false });
    await expect(service.ensureMigrated('nobody')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
