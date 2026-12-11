# Commission purge

A `COMPLETED`, `CANCELLED` or `DECLINED` commission is scrubbed after a
retention window for its status. Before 2026-12-11 only completed commissions
were purged (`art.commission.retentiondays`, default 30 days, 1-365).

## Retention per status

Decided 2026-12-11: the windows come from `SystemParameters` (AppConfig), not
hard-coded values.

| System parameter                                      | Meaning                 | Suggested value |
| ----------------------------------------------------- | ----------------------- | --------------- |
| `art.commission.retention.completed.default` / `.max` | days after completion   | 30 / 365        |
| `art.commission.retention.cancelled.default` / `.max` | days after cancellation | 30 / 365        |
| `art.commission.retention.declined.default` / `.max`  | days after decline      | 7 / 90          |

- Each artist may set their own value per status in Commission settings,
  between 1 and that status's `.max`. With no artist value, `.default` applies.
  The artist setting working inside the system limits is an interpretation of
  the decision.
- The existing `art.commission.retentiondays` setting is migrated to the
  artist's `completed` value.
- Changing a system parameter reschedules nothing; only new completions,
  cancellations and declines use it. Changing an artist value reschedules that
  artist's queued purges for that status, as below.
- Cancelled and declined commissions keep the same "Kept" set as completed
  ones, minus result images (they have none to keep).

## Scheduling

- `CommissionsService.updateStatus` to `COMPLETED`, `CANCELLED` or `DECLINED`
  schedules a `COMMISSION_PURGE` process-queue job at now + that status's
  retention; leaving the status cancels it. Decline-at-close schedules them
  the same way.
- Retention changes apply to commissions completed afterwards, not to jobs
  already queued.
- The `commission_purge_backfill` migration queues existing completed
  commissions at their completion time + 30 days, not immediately.
- `CommissionPurgeExecutor` runs from `POST /cron/queue/process`; failures retry
  with the normal backoff. It no-ops if the commission is gone, already purged,
  or no longer in the status it was scheduled for.

## Kept

- `Client` (customer details).
- The accepted terms version and acceptance time (`termsVersionId`,
  `termsAcceptedAt`), as the record of the agreement.
- `Commission` row and `CommissionStatusHistory` (the log) - history `note`s are
  nulled because they can carry conversation.
- `CommissionDetail`: type, option key, add-on keys, currency, quote, payment
  status, `referenceAssets`.
- Result images: final progress images become `Asset`s with `commissionId`,
  tagged with the type tag plus option and add-on keys. `isPrivate` is set from
  `Commission.allowGalleryPost`, so refusals stay out of the public gallery.

## Removed

- Comments and progress entries (messages, timeline), and the storage objects
  only they referenced (via `CommissionAttachmentsService.release`).
- `idea`, deadline, contact platform/value, every step timestamp, estimate,
  original quote, quote-sent time, priority.
- Passcode. The `accessCode` is rotated, so old client links 404.

`purgedAt` marks the result; status changes on a purged commission are rejected.

## Gallery consent and private fee

- `allowGalleryPost` is set on the order form, on artist-created commissions,
  and per queue item (`PATCH` visibility). New orders default to
  `art.commission.gallerypostdefault`.
- `art.commission.privatefee` is added to the estimate only when
  `allowGalleryPost` is false at submission. Later toggles never touch `quote`,
  which only changes through `updateQuote`.

## Retention changes, notices and lookups

- Saving a new retention value reschedules every queued purge for that artist
  (completion time + new days).
- Clients see when their chat and files will be deleted (`purgeAt` on the order
  page); artists see the same on the detail page, or "purged on" afterwards,
  where only the status log is shown.
- The client's email lookup omits purged commissions; their old links 404.
- Result images are only forced private when gallery posting was refused; the
  purge never publishes an image.

## Known gaps

- Artists cannot create private commissions from the workspace UI (no such form
  exists yet), so that path only gets the settings default.
- Commission-group comments are not touched by the purge.
- The order form still recomputes the estimate client-side, as before.
- Tags use the type tag plus raw option/add-on keys, by design.

## UI

- Order form: "OK to post in gallery" checkbox; the estimate shows the private
  fee when it is unchecked.
- Order settings (client, via access code): gallery consent switch.
- Commission detail (artist): allow/disallow gallery post button.
- Settings: retention days per status (within the system limits), gallery
  default, private fee.
