import { NotFoundException } from '@nestjs/common';
import type { Database } from '@/infra/db';
import type { RedisClient } from '@/infra/redis';
import type { AiService } from '@/modules/ai/services/ai.service';
import type { CommissionStagesService } from '@/modules/commission-stages/services/commission-stages.service';
import { StageSuggestionsService } from '@/modules/commission-stages/services/stage-suggestions.service';
import { StageIdeaStatus } from '@/modules/commission-stages/dto/stage-suggestions.dto';

type Saved = {
  data: { kind: string; payload: { ideas: Record<string, unknown>[] } };
};

const row = (ideas: unknown[] = []) => ({
  id: 'run',
  artistId: 'artist',
  commissionTypeId: null,
  kind: 'TYPE_STAGES',
  finishedOrders: 0,
  payload: { ideas },
  modelId: null,
  createdAt: new Date(0),
  updatedAt: new Date(0),
});

interface Setup {
  used?: string;
  limit?: string | null;
  finished?: number;
  answer?: unknown;
  latest?: ReturnType<typeof row> | null;
}

const IDEAS = {
  ideas: [{ label: 'Colour check', reason: 'r', afterKey: 'sketch' }],
};

function build({
  used = '0',
  limit = null,
  finished = 0,
  answer = IDEAS,
  latest = null,
}: Setup = {}) {
  const db = {
    aiSuggestion: {
      findFirst: jest.fn().mockResolvedValue(latest),
      create: jest
        .fn<Promise<ReturnType<typeof row>>, [Saved]>()
        .mockResolvedValue(row()),
      update: jest.fn((args: { data: { payload: { ideas: unknown[] } } }) =>
        Promise.resolve(row(args.data.payload.ideas)),
      ),
    },
    commission: {
      count: jest.fn().mockResolvedValue(finished),
      findMany: jest.fn().mockResolvedValue([]),
    },
    commissionType: { findUnique: jest.fn() },
    systemParameters: {
      findUnique: jest
        .fn()
        .mockResolvedValue(limit === null ? null : { value: limit }),
    },
  };
  const redis = {
    get: jest.fn().mockResolvedValue(used),
    incr: jest.fn().mockResolvedValue(1),
    expire: jest.fn(),
  };
  const ai = { generateJson: jest.fn().mockResolvedValue(answer) };
  const stages = {
    getPlan: jest.fn().mockResolvedValue({
      stages: [
        {
          key: 'sketch',
          label: 'Sketch',
          description: null,
          days: 3,
          active: true,
        },
      ],
      payments: [],
    }),
  };
  const service = new StageSuggestionsService(
    db as unknown as Database,
    redis as unknown as RedisClient,
    ai as unknown as AiService,
    stages as unknown as CommissionStagesService,
  );
  return { db, redis, ai, service };
}

describe('StageSuggestionsService', () => {
  it('saves cleaned ideas and counts the run', async () => {
    const { db, redis, service } = build();
    const result = await service.run('artist', null, 'vi');
    expect(result.failed).toBe(false);
    expect(redis.incr).toHaveBeenCalled();
    const saved = db.aiSuggestion.create.mock.calls[0][0].data;
    expect(saved.kind).toBe('TYPE_STAGES');
    expect(saved.payload.ideas).toHaveLength(1);
    expect(saved.payload.ideas[0]).toMatchObject({
      key: 'colour-check',
      afterKey: 'sketch',
    });
  });

  it('uses order history once there are enough finished orders', async () => {
    const { db, service } = build({ finished: 7 });
    await service.run('artist', null);
    expect(db.commission.findMany).toHaveBeenCalled();
    expect(db.aiSuggestion.create.mock.calls[0][0].data.kind).toBe('HISTORY');
  });

  it('stops at the daily limit without calling the AI', async () => {
    const { ai, redis, service } = build({ used: '2', limit: '2' });
    const result = await service.run('artist', null);
    expect(result.limitReached).toBe(true);
    expect(ai.generateJson).not.toHaveBeenCalled();
    expect(redis.incr).not.toHaveBeenCalled();
  });

  it('reports a failed run and saves nothing', async () => {
    const { db, service } = build({ answer: null });
    const result = await service.run('artist', null);
    expect(result.failed).toBe(true);
    expect(db.aiSuggestion.create).not.toHaveBeenCalled();
  });

  it('marks one idea dismissed', async () => {
    const idea = { id: 'i1', status: StageIdeaStatus.PENDING };
    const { service } = build({
      latest: row([idea, { id: 'i2', status: 'PENDING' }]),
    });
    const dto = await service.setIdeaStatus(
      'artist',
      'run',
      'i1',
      StageIdeaStatus.DISMISSED,
    );
    expect(dto.ideas.map((item) => item.status)).toEqual([
      'DISMISSED',
      'PENDING',
    ]);
  });

  it('refuses an idea that is not in the run', async () => {
    const { service } = build({ latest: row([]) });
    await expect(
      service.setIdeaStatus('artist', 'run', 'x', StageIdeaStatus.ADDED),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
