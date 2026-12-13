import { CommissionDeclineEmailExecutor } from '@/modules/commission-decline/services/commission-decline.executor';

function build(
  overrides: Record<string, unknown> = {},
  templateValue: string | null = '42',
) {
  const commission = {
    id: 'c1',
    status: 'DECLINED',
    purgedAt: null,
    client: { email: 'mira@example.com', name: 'Mira' },
    artist: { name: 'Hatohui' },
    detail: {
      declineEmailSentAt: null,
      commissionType: { key: 'full', label: 'Full illustration' },
    },
    ...overrides,
  };
  const db = {
    commission: { findUnique: jest.fn().mockResolvedValue(commission) },
    commissionDetail: { update: jest.fn() },
    systemParameters: {
      findUnique: jest
        .fn()
        .mockResolvedValue(templateValue ? { value: templateValue } : null),
    },
  };
  const email = { sendTemplateEmail: jest.fn() };
  const executor = new CommissionDeclineEmailExecutor(
    db as never,
    email as never,
  );
  return { executor, db, email };
}

describe('CommissionDeclineEmailExecutor', () => {
  it('emails the client once and records it', async () => {
    const { executor, db, email } = build();
    await executor.execute('c1');
    expect(email.sendTemplateEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: [{ email: 'mira@example.com', name: 'Mira' }],
        templateId: 42,
      }),
    );
    expect(db.commissionDetail.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { commissionId: 'c1' } }),
    );
  });

  it('sends nothing once the request was restored, emailed or purged', async () => {
    for (const override of [
      { status: 'PENDING' },
      { purgedAt: new Date() },
      {
        detail: {
          declineEmailSentAt: new Date(),
          commissionType: null,
        },
      },
    ]) {
      const { executor, email } = build(override);
      await executor.execute('c1');
      expect(email.sendTemplateEmail).not.toHaveBeenCalled();
    }
  });

  it('waits quietly while no template is set', async () => {
    const { executor, db, email } = build({}, null);
    await executor.execute('c1');
    expect(email.sendTemplateEmail).not.toHaveBeenCalled();
    expect(db.commissionDetail.update).not.toHaveBeenCalled();
  });
});
