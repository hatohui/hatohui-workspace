import { CommissionFollowersEmailExecutor } from '@/modules/commission-followers/services/commission-followers.executor';

function build({
  opening = {},
  followers = 2,
  batchSize = '5',
}: {
  opening?: Record<string, unknown>;
  followers?: number;
  batchSize?: string;
} = {}) {
  const rows = Array.from({ length: followers }, (_, i) => ({
    id: `f${i}`,
    email: `f${i}@example.com`,
    unsubscribeToken: `t${i}`,
  }));
  const db = {
    commissionOpening: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'o1',
        artistId: 'a1',
        status: 'OPEN',
        followersNotifiedAt: null,
        postTitle: 'January',
        closesAt: null,
        slotCap: 5,
        artist: { name: 'Hatohui' },
        ...opening,
      }),
      update: jest.fn(),
    },
    systemParameters: {
      findMany: jest.fn().mockResolvedValue([
        { type: 'art.commissionopen.templateid', value: '12' },
        { type: 'art.followers.batchsize', value: batchSize },
      ]),
    },
    commissionFollower: {
      findMany: jest.fn(({ take }: { take: number }) => rows.slice(0, take)),
      update: jest.fn(),
    },
  };
  const email = { sendTemplateEmail: jest.fn() };
  const queue = { schedule: jest.fn() };
  const executor = new CommissionFollowersEmailExecutor(
    db as never,
    email as never,
    queue as never,
  );
  return { executor, db, email, queue };
}

describe('CommissionFollowersEmailExecutor', () => {
  it('emails every follower with their own unsubscribe link, then marks the opening', async () => {
    const { executor, db, email, queue } = build();
    await executor.execute('o1');
    expect(email.sendTemplateEmail).toHaveBeenCalledTimes(2);
    const [, second] = email.sendTemplateEmail.mock.calls as [
      [{ params: { unsubscribeUrl: string } }],
      [{ params: { unsubscribeUrl: string } }],
    ];
    expect(second[0].params.unsubscribeUrl).toBe(
      'https://art.hatohui.com/unsubscribe/t1',
    );
    expect(db.commissionFollower.update).toHaveBeenCalledTimes(2);
    expect(db.commissionOpening.update).toHaveBeenCalled();
    expect(queue.schedule).not.toHaveBeenCalled();
  });

  it('sends one batch and queues the rest', async () => {
    const { executor, db, email, queue } = build({
      followers: 5,
      batchSize: '2',
    });
    await executor.execute('o1');
    expect(email.sendTemplateEmail).toHaveBeenCalledTimes(2);
    expect(queue.schedule).toHaveBeenCalled();
    expect(db.commissionOpening.update).not.toHaveBeenCalled();
  });

  it('skips an opening that is closed or already announced', async () => {
    for (const opening of [
      { status: 'CLOSED' },
      { followersNotifiedAt: new Date() },
    ]) {
      const { executor, email } = build({ opening });
      await executor.execute('o1');
      expect(email.sendTemplateEmail).not.toHaveBeenCalled();
    }
  });
});
