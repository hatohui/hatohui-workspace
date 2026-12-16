import {
  CommissionOpeningEndMode,
  CommissionOpeningStatus,
} from '@prisma/client';
import {
  isDueToClose,
  isDueToOpen,
  openingRulesProblem,
} from '@/modules/commission-openings/utils/opening-rules';

const now = new Date('2026-12-13T10:00:00Z');
const later = '2026-12-20T10:00:00Z';
const earlier = '2026-12-01T10:00:00Z';

describe('openingRulesProblem', () => {
  it('accepts manual and never-ending openings with nothing else', () => {
    for (const endMode of [
      CommissionOpeningEndMode.MANUAL,
      CommissionOpeningEndMode.INDEFINITE,
    ]) {
      expect(openingRulesProblem({ endMode }, now)).toBeNull();
    }
  });

  it('needs a slot cap for the slot modes and rejects it otherwise', () => {
    expect(
      openingRulesProblem({ endMode: CommissionOpeningEndMode.SLOT_CAP }, now),
    ).toMatch(/slotCap is required/);
    expect(
      openingRulesProblem(
        { endMode: CommissionOpeningEndMode.SLOT_CAP, slotCap: 5 },
        now,
      ),
    ).toBeNull();
    expect(
      openingRulesProblem(
        { endMode: CommissionOpeningEndMode.MANUAL, slotCap: 5 },
        now,
      ),
    ).toMatch(/only applies/);
  });

  it('keeps the cap above what is already taken', () => {
    expect(
      openingRulesProblem(
        { endMode: CommissionOpeningEndMode.SLOT_CAP, slotCap: 3 },
        now,
        3,
      ),
    ).toMatch(/more than the 3/);
  });

  it('needs a future close time for the time modes', () => {
    expect(
      openingRulesProblem(
        { endMode: CommissionOpeningEndMode.TIME_LIMIT },
        now,
      ),
    ).toMatch(/closesAt is required/);
    expect(
      openingRulesProblem(
        { endMode: CommissionOpeningEndMode.TIME_LIMIT, closesAt: earlier },
        now,
      ),
    ).toMatch(/future/);
    expect(
      openingRulesProblem(
        {
          endMode: CommissionOpeningEndMode.SLOT_CAP_OR_TIME,
          slotCap: 5,
          closesAt: later,
        },
        now,
      ),
    ).toBeNull();
    expect(
      openingRulesProblem(
        { endMode: CommissionOpeningEndMode.INDEFINITE, closesAt: later },
        now,
      ),
    ).toMatch(/only applies/);
  });

  it('closes after it opens', () => {
    expect(
      openingRulesProblem(
        {
          endMode: CommissionOpeningEndMode.TIME_LIMIT,
          closesAt: later,
          scheduledAt: '2026-12-21T10:00:00Z',
        },
        now,
      ),
    ).toMatch(/after the opening time/);
  });
});

describe('isDueToOpen / isDueToClose', () => {
  const base = {
    endMode: CommissionOpeningEndMode.TIME_LIMIT,
    scheduledAt: new Date(earlier),
    closesAt: new Date(earlier),
  };

  it('opens a scheduled opening whose time has come', () => {
    expect(
      isDueToOpen({ ...base, status: CommissionOpeningStatus.SCHEDULED }, now),
    ).toBe(true);
    expect(
      isDueToOpen({ ...base, status: CommissionOpeningStatus.OPEN }, now),
    ).toBe(false);
    expect(
      isDueToOpen(
        {
          ...base,
          status: CommissionOpeningStatus.SCHEDULED,
          scheduledAt: new Date(later),
        },
        now,
      ),
    ).toBe(false);
  });

  it('closes an open timed opening past its close time only', () => {
    expect(
      isDueToClose({ ...base, status: CommissionOpeningStatus.OPEN }, now),
    ).toBe(true);
    expect(
      isDueToClose(
        {
          ...base,
          status: CommissionOpeningStatus.OPEN,
          endMode: CommissionOpeningEndMode.SLOT_CAP,
        },
        now,
      ),
    ).toBe(false);
    expect(
      isDueToClose({ ...base, status: CommissionOpeningStatus.CLOSED }, now),
    ).toBe(false);
  });
});
