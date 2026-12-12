import { buildDefaultOrderForm } from '@/modules/order-forms/utils/default-order-form';
import { validateOrderForm } from '@/modules/order-forms/utils/validate-order-form';
import type { CommissionPricingDto } from '@/modules/commission-pricing/dto/commission-pricing.dto';
import type { SaveOrderFormFieldDto } from '@/modules/order-forms/dto/order-form.dto';

const pricing = {
  options: [
    {
      label: 'Flat',
      commissionTypeId: 'type-1',
      priceMode: 'FIXED',
      minPrice: 4000,
      maxPrice: null,
    },
    {
      label: 'Render',
      commissionTypeId: 'type-1',
      priceMode: 'RANGE',
      minPrice: 6000,
      maxPrice: 9000,
    },
    {
      label: 'Other type',
      commissionTypeId: 'type-2',
      priceMode: 'FIXED',
      minPrice: 1000,
      maxPrice: null,
    },
  ],
  addons: [
    {
      label: 'Background',
      priceMode: 'STARTING_FROM',
      minPrice: 1500,
      maxPrice: null,
      percent: null,
    },
    {
      label: 'Commercial',
      priceMode: 'PERCENTAGE',
      minPrice: null,
      maxPrice: null,
      percent: 50,
    },
  ],
  rushFee: { enabled: true, thresholdDays: 7, feeAmount: 2500 },
  privateFee: 1500,
  galleryPostDefault: true,
  currency: 'USD',
} as unknown as CommissionPricingDto;

describe('buildDefaultOrderForm', () => {
  const fields = buildDefaultOrderForm(pricing, 'type-1');

  it("prices the type's options and the add-ons", () => {
    expect(fields[0].choices).toEqual([
      { label: 'Flat', priceMode: 'FIXED', amount: 4000, maxAmount: null },
      { label: 'Render', priceMode: 'RANGE', amount: 6000, maxAmount: 9000 },
    ]);
    expect(fields[1].choices?.[1]).toEqual({
      label: 'Commercial',
      priceMode: 'PERCENTAGE',
      amount: 50,
    });
  });

  it('carries the rush and private fees', () => {
    expect(fields.find((field) => field.kind === 'DATE')?.config).toEqual({
      rushDays: 7,
      rushAmount: 2500,
    });
    expect(
      fields.find((field) => field.systemKey === 'GALLERY_CONSENT')?.config,
    ).toEqual({ privateFee: 1500 });
  });

  it('leaves out the option question on the default form', () => {
    const defaults = buildDefaultOrderForm(pricing, null);
    expect(defaults.some((field) => field.kind === 'SINGLE_CHOICE')).toBe(
      false,
    );
  });

  it('passes its own checks', () => {
    expect('fields' in validateOrderForm(fields)).toBe(true);
  });
});

describe('validateOrderForm', () => {
  const base = buildDefaultOrderForm(pricing, 'type-1');
  const problem = (fields: SaveOrderFormFieldDto[]) => {
    const result = validateOrderForm(fields);
    return 'problem' in result ? result.problem : null;
  };

  it('keeps every built-in block', () => {
    expect(
      problem(base.filter((field) => field.systemKey !== 'TERMS')),
    ).toContain('TERMS');
  });

  it("won't change a built-in block's kind", () => {
    const fields = base.map((field) =>
      field.systemKey === 'IDEA'
        ? { ...field, kind: 'SHORT_TEXT' as const }
        : field,
    );
    expect(problem(fields)).not.toBeNull();
  });

  it('refuses a second contact block', () => {
    expect(
      problem([...base, { kind: 'CONTACT', label: 'More', required: false }]),
    ).not.toBeNull();
  });

  it('needs a top price above the start of a range', () => {
    const fields = base.map((field, index) =>
      index === 0
        ? {
            ...field,
            choices: [
              { label: 'Bad', priceMode: 'RANGE' as const, amount: 50 },
            ],
          }
        : field,
    );
    expect(problem(fields)).toContain('top price');
  });

  it('always requires the idea, contact and terms', () => {
    const result = validateOrderForm(
      base.map((field) => ({ ...field, required: false })),
    );
    expect('fields' in result && result.fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ systemKey: 'TERMS', required: true }),
        expect.objectContaining({ systemKey: 'IDEA', required: true }),
      ]),
    );
  });
});
