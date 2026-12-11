# Stages and payment policy

Decided 2026-12-11 (see the decision log in
[`../commission-open/prd.md`](../commission-open/prd.md#decision-log-2026-12-11)).
AI suggestions for both live in [`../ai-suggestions/`](../ai-suggestions/README.md).

## Problem

`CommissionStatus` mixes two things: where a request is in triage
(`PENDING`, `ACCEPTED`, `DECLINED`) and how far the artwork has got
(`NOT_YET_STARTED`, `QUEUED`, `SKETCH`, `CONFIRMED`, `ONGOING`). The production
half overlaps itself (`ACCEPTED` / `NOT_YET_STARTED` / `QUEUED` mean nearly the
same thing) and repeats the step timestamps on `CommissionDetail`
(`sketchConfirmedAt`, `lineDoneAt`, `coloringDoneAt`). Every artist is forced
into the same pipeline, and nothing says when money is due:
`CommissionDetail.paymentStatus` is a single hand-set flag.

## Decisions

- **Stages are defined by each artist.** An artist keeps an ordered list of
  stages (for example Sketch, Lines, Color, Render). A commission type may use
  its own list instead of the artist's default.
- **Lifecycle and stage are separate.** `Commission.status` keeps only what the
  system itself depends on: triage, the slot cap and the purge.

  | Status        | Meaning                                       | Used by                       |
  | ------------- | --------------------------------------------- | ----------------------------- |
  | `PENDING`     | submitted, not triaged                        | triage tabs, decline-at-close |
  | `ACCEPTED`    | taken, quote not yet sent or not yet agreed   | slot cap                      |
  | `IN_PROGRESS` | work under way; the artist's stage says where | slot cap, stage tracker       |
  | `COMPLETED`   | delivered                                     | slot cap, purge               |
  | `DECLINED`    | not taken                                     | purge                         |
  | `CANCELLED`   | stopped after acceptance                      | purge                         |

  Everything between `ACCEPTED` and `COMPLETED` is the artist's own stage list.
  This is an interpretation of "artist-defined stages": the six statuses above
  stay fixed because openings, slot caps and the purge are built on them.

- **Stages are snapshotted onto the order.** When the quote is sent, the
  order copies the stage list it will follow. Editing the artist's list later
  never changes an order already in progress. The artist may still add, rename
  or skip a stage on one order.
- **Payment policy is a list of steps, each tied to a stage.** A step is an
  amount (a percent of the quote or a fixed sum) due when the order reaches a
  stage, for example "50% at Sketch, 50% before delivery". Each artist has a
  default policy; a commission type may override it.
- **Payment is marked by hand.** Steps do not hold work back: an order can
  move to the next stage whether or not a step is paid. The artist marks each
  step paid; the order's payment state is derived from its steps.
- **The client sees both.** The order page shows the stages (done, current,
  next) and each payment step with its amount and whether it is due or paid.

## Data model

```text
ArtistStage          id, artistId, commissionTypeId?, label, position, active
PaymentPolicyStep    id, artistId, commissionTypeId?, stageKey, mode (PERCENT|FIXED),
                     amount, position, label?
CommissionStage      id, commissionId, label, position, startedAt?, doneAt?, skipped
CommissionPayment    id, commissionId, stageId?, label, amount, dueAt?, paidAt?, note?
Commission           + currentStageId?
```

- `commissionTypeId` null means the artist's default list; a non-null row set
  overrides it for that type.
- `PaymentPolicyStep.stageKey` points at a stage by its label key so the policy
  survives reordering. `"delivery"` is a reserved key for "before delivery".
- `CommissionPayment.amount` is resolved to a number in the order's currency
  when the quote is sent (a percent becomes a sum), so later quote edits ask
  the artist whether to recalculate unpaid steps.
- `CommissionDetail.paymentStatus` becomes derived: `NOT_YET` (no step paid),
  `PARTIAL`, `FULL`. `REQUESTED` is dropped.
- `CommissionDetail` step timestamps (`ideaConfirmedAt` … `finishedAt`) and the
  old production statuses are migrated into `CommissionStage` rows and then
  removed.

## Migration of existing orders

| Old status                                                  | New status    | Stage                    |
| ----------------------------------------------------------- | ------------- | ------------------------ |
| `PENDING`, `ACCEPTED`, `DECLINED`, `CANCELLED`, `COMPLETED` | same          | none                     |
| `NOT_YET_STARTED`, `QUEUED`                                 | `IN_PROGRESS` | first stage, not started |
| `SKETCH`, `CONFIRMED`                                       | `IN_PROGRESS` | Sketch                   |
| `ONGOING`                                                   | `IN_PROGRESS` | first stage after Sketch |

Existing artists get a default list (Sketch, Lines, Color, Final) built from
the old timestamps, which they can edit. Rehearse on a production-shaped copy
first, as the [commission-open migrations section](../commission-open/prd.md#migrations)
requires.

## Screens

- Stage editor (artist settings, with per-type override and AI suggestions).
- Payment policy editor (same page as stages, steps shown beside the stage
  they hang off).
- Order detail: stage tracker the artist moves forward, payment panel with
  "mark paid".
- Client order page: stage tracker and payment steps.
