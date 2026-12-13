import {
  finishStage,
  firstStage,
  moveToStage,
  skipStage,
  type MovableStage,
} from '@/modules/commission-plan/utils/stage-moves';

const now = new Date('2026-12-13T10:00:00Z');
const earlier = new Date('2026-12-10T10:00:00Z');

const stage = (
  id: string,
  position: number,
  extra: Partial<MovableStage> = {},
): MovableStage => ({
  id,
  position,
  startedAt: null,
  doneAt: null,
  skipped: false,
  ...extra,
});

describe('stage moves', () => {
  it('starts on the first stage that is not skipped', () => {
    expect(
      firstStage([stage('b', 1), stage('a', 0, { skipped: true })])?.id,
    ).toBe('b');
  });

  it('finishes the current stage and starts the next one', () => {
    const stages = [
      stage('a', 0, { startedAt: earlier }),
      stage('b', 1, { skipped: true }),
      stage('c', 2),
    ];
    expect(finishStage(stages, 'a', now)).toEqual({
      changes: [
        { id: 'a', doneAt: now, startedAt: earlier },
        { id: 'c', startedAt: now },
      ],
      currentStageId: 'c',
    });
  });

  it('has no current stage after the last one', () => {
    const result = finishStage(
      [stage('a', 0, { startedAt: earlier })],
      'a',
      now,
    );
    expect(result.currentStageId).toBeNull();
  });

  it('moves back and clears later stages', () => {
    const stages = [
      stage('a', 0, { startedAt: earlier, doneAt: earlier }),
      stage('b', 1, { startedAt: earlier, doneAt: now }),
      stage('c', 2, { startedAt: now }),
    ];
    expect(moveToStage(stages, 'b', now)).toEqual({
      changes: [
        { id: 'a', startedAt: earlier, doneAt: earlier },
        { id: 'b', startedAt: earlier, doneAt: null },
        { id: 'c', startedAt: null, doneAt: null },
      ],
      currentStageId: 'b',
    });
  });

  it('marks stages before a later target done', () => {
    const result = moveToStage([stage('a', 0), stage('b', 1)], 'b', now);
    expect(result.changes[0]).toEqual({ id: 'a', startedAt: now, doneAt: now });
  });

  it('will not move to a skipped stage', () => {
    expect(() =>
      moveToStage([stage('a', 0, { skipped: true })], 'a', now),
    ).toThrow();
  });

  it('skipping the current stage moves to the next', () => {
    const stages = [stage('a', 0, { startedAt: earlier }), stage('b', 1)];
    expect(skipStage(stages, 'a', 'a', now)).toEqual({
      changes: [{ id: 'b', startedAt: now }],
      currentStageId: 'b',
    });
  });

  it('skipping another stage keeps the current one', () => {
    const stages = [stage('a', 0), stage('b', 1)];
    expect(skipStage(stages, 'b', 'a', now)).toEqual({
      changes: [],
      currentStageId: 'a',
    });
  });
});
