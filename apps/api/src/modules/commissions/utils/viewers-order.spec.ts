import { isViewersOrder } from '@/modules/commissions/utils/viewers-order';

describe('isViewersOrder', () => {
  const viewer = { id: 'user-1', email: 'Mira@Example.com' };

  it('matches the same email in any case', () => {
    expect(
      isViewersOrder({ userId: null, email: 'mira@example.com' }, viewer),
    ).toBe(true);
  });

  it('matches the linked account even with another email', () => {
    expect(
      isViewersOrder({ userId: 'user-1', email: 'old@example.com' }, viewer),
    ).toBe(true);
  });

  it('does not match someone else', () => {
    expect(
      isViewersOrder({ userId: 'user-2', email: 'work@example.com' }, viewer),
    ).toBe(false);
  });
});
