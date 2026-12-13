import { PaymentAmountMode } from '@prisma/client';
import {
  DELIVERY_STAGE_KEY,
  STAGE_LIMITS,
} from '@/modules/commission-stages/commission-stages.constants';
import type { SaveStagePlanDto } from '@/modules/commission-stages/dto/stage-plan.dto';

/** Checks what class-validator can't: keys, links and percent ranges. */
export function stagePlanProblem(plan: SaveStagePlanDto): string | null {
  const keys = new Set<string>();
  for (const stage of plan.stages) {
    if (stage.key === DELIVERY_STAGE_KEY)
      return `"${DELIVERY_STAGE_KEY}" is reserved for the last step`;
    if (keys.has(stage.key)) return `Stage key "${stage.key}" is used twice`;
    if (!stage.label.trim()) return 'Every stage needs a name';
    keys.add(stage.key);
  }
  for (const step of plan.payments) {
    if (step.stageKey !== DELIVERY_STAGE_KEY && !keys.has(step.stageKey))
      return `Payment step points at a missing stage "${step.stageKey}"`;
    if (
      step.mode === PaymentAmountMode.PERCENT &&
      step.amount > STAGE_LIMITS.percent
    )
      return 'A percent step can be at most 100';
  }
  return null;
}
