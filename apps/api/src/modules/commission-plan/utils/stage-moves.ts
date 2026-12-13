export interface MovableStage {
  id: string;
  position: number;
  startedAt: Date | null;
  doneAt: Date | null;
  skipped: boolean;
}

export interface StageChange {
  id: string;
  startedAt?: Date | null;
  doneAt?: Date | null;
}

export interface StageMove {
  changes: StageChange[];
  /** The stage now being worked on; null once every stage is done */
  currentStageId: string | null;
}

const byPosition = (stages: MovableStage[]) =>
  [...stages].sort((a, b) => a.position - b.position);

/** The first stage that isn't skipped, which work starts on. */
export function firstStage(stages: MovableStage[]): MovableStage | null {
  return byPosition(stages).find((stage) => !stage.skipped) ?? null;
}

/** The next stage after this one that isn't skipped. */
function nextAfter(
  stages: MovableStage[],
  position: number,
): MovableStage | null {
  return (
    byPosition(stages).find(
      (stage) => stage.position > position && !stage.skipped,
    ) ?? null
  );
}

/** Marks the current stage done and starts the next one. */
export function finishStage(
  stages: MovableStage[],
  currentStageId: string,
  now: Date,
): StageMove {
  const current = stages.find((stage) => stage.id === currentStageId);
  if (!current) throw new Error('The current stage is not on this order');
  const next = nextAfter(stages, current.position);
  const changes: StageChange[] = [
    { id: current.id, doneAt: now, startedAt: current.startedAt ?? now },
  ];
  if (next) changes.push({ id: next.id, startedAt: next.startedAt ?? now });
  return { changes, currentStageId: next?.id ?? null };
}

/**
 * Makes any stage the current one. Stages before it count as done, and
 * stages after it go back to not started, so a mistaken "done" can be undone.
 */
export function moveToStage(
  stages: MovableStage[],
  targetId: string,
  now: Date,
): StageMove {
  const target = stages.find((stage) => stage.id === targetId);
  if (!target) throw new Error('That stage is not on this order');
  if (target.skipped) throw new Error('That stage is skipped');

  const changes: StageChange[] = [];
  for (const stage of stages) {
    if (stage.id === target.id) {
      changes.push({
        id: stage.id,
        startedAt: stage.startedAt ?? now,
        doneAt: null,
      });
    } else if (stage.position < target.position && !stage.skipped) {
      changes.push({
        id: stage.id,
        startedAt: stage.startedAt ?? now,
        doneAt: stage.doneAt ?? now,
      });
    } else if (stage.position > target.position) {
      changes.push({ id: stage.id, startedAt: null, doneAt: null });
    }
  }
  return { changes, currentStageId: target.id };
}

/**
 * Skipping the stage being worked on moves work to the next one, without
 * marking the skipped stage done.
 */
export function skipStage(
  stages: MovableStage[],
  stageId: string,
  currentStageId: string | null,
  now: Date,
): StageMove {
  const stage = stages.find((item) => item.id === stageId);
  if (!stage) throw new Error('That stage is not on this order');
  if (stage.id !== currentStageId) {
    return { changes: [], currentStageId };
  }
  const next = nextAfter(stages, stage.position);
  return {
    changes: next ? [{ id: next.id, startedAt: next.startedAt ?? now }] : [],
    currentStageId: next?.id ?? null,
  };
}
