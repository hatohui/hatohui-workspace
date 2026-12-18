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

## What is built (stage and payment editor)

- `ArtistStage` and `PaymentPolicyStep` exist, with `key`, `description` and
  `days` on stages so the editor can show "~3 days" and payments can point at
  a stage by key. `label` on payment steps is left out for now.
- `GET / PUT / DELETE /commission-stages/mine?commissionTypeId=` read, replace
  and drop a list. A type with no rows of its own follows the shared list
  (`commissionTypeId` null); an artist with no rows at all sees a starter list
  (Sketch, Line art, Flat colours, Rendering; 50% at Sketch, 50% at delivery)
  until the first save.
- The editor is the "Stages and payments" tab of Order forms. It saves on its
  own after a pause and is not part of form publishing, but publishing waits
  while percent steps add up to more or less than 100%. With a fixed sum in the
  plan, only going over 100% stops publishing, since the share depends on the
  quote.
- A type on the shared list edits that list. "Make its own copy" forks it for
  the type; "Use the shared list" deletes the type's own rows after a confirm.
- Switching a stage off keeps it in the list for orders already using it and
  leaves it out of new ones.
- AI stage ideas (#104, #105): `GET/POST /commission-stages/mine/suggestions`
  read and run ideas for one list, and `POST .../:suggestionId/ideas/:ideaId/added`
  or `/dismissed` record what the artist did. Each run is an `AiSuggestion` row
  with up to 3 ideas; ideas show inline after the stage they name and change
  nothing until added. A list that never had a run gets one when the tab opens;
  later runs are by hand. Runs per artist per UTC day come from the
  `art.ai.dailylimit` system parameter (scope ART, default 10). With 5 or more
  finished orders a run also gets their timings (median days per status, total
  days, how many went back a status); no notes, names or client text.

## What is built (artist order page, #120 and #102)

- `CommissionStage` and `CommissionPayment` hold each order's own copy of the
  stages and payment steps. They are copied when the quote is sent or when the
  artist starts work, whichever comes first. A step tied to a stage the order
  leaves out moves to the next copied stage, or to delivery.
- `IN_PROGRESS` joins `CommissionStatus`; `Commission.currentStageId` says
  where the work is. The old status values stay until the #103 migration.
- `/commissions/:id/plan` reads the plan and takes the artist's actions:
  start work, finish the current stage, move to a stage, add, rename, skip or
  bring back a stage, and mark a step paid or not paid. The order's payment
  status follows its steps. Percent steps not paid yet follow quote changes.
- A final update or a delivery marks every stage done. The queue shows an
  `IN_PROGRESS` order as Sketching while it is on its first stage.
- The order page shows the header with the stage strip, the "Now" card with
  the next action, the request, payments, history and updates with private
  notes. History is built from status changes, finished stages and paid steps.
- Still to come: the status migration (#103).

## What is built (a new price after a payment, and the client's yes)

- Once a step is paid, editing the quote keeps paid steps. When the new price
  no longer matches the steps, the artist can spread what is left of it over
  the steps still due (each keeps its share), or leave them as they are.
  With every step paid, spreading adds one step before delivery for the rest.
  A price below what was already paid is refused. `SendQuotePlanDto.dueSteps`
  carries the choice (`SPREAD` or `KEEP`).
- The client agrees to a sent quote in the quote window of their order page
  (`POST /commissions/lookup/code/:code/quote/agree`). That records the
  agreement and starts the order on its first stage, the same as the artist
  marking it agreed after a DM.
