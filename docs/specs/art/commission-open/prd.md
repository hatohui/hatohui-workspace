# Commission Opening — PRD

Source diagram: [`../flows/commission-open.bpmn`](../flows/commission-open.bpmn)

## Problem

Artists on `apps/art` run commission intake manually: DMs, a separate Google
Form for submissions, manual review, then Trello cards to track accepted work.
There is no connected flow from "I'm open for commissions" to "these are my
confirmed slots," and no way for interested clients to hear that an opening
started.

## Decision log (2026-12-11)

Settled with the site owner after comparing both flow diagrams with the code.
Where a section below disagrees with this log, the log wins.

| #   | Topic     | Decision                                                                                                                           | Spec                                                                                                   |
| --- | --------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1   | Scope     | Built for one artist now; the backend stays artist-scoped so more artists can come later.                                          | [single-artist](../single-artist/README.md)                                                            |
| 2   | Payments  | Each artist's own policy, as payment steps tied to stages. Paid status is marked by hand; steps don't hold work back.              | [stages-and-payments](../stages-and-payments/README.md)                                                |
| 3   | Stages    | Each artist defines their own stages. Bedrock suggests them per type, from the artist's history and per order.                     | [stages-and-payments](../stages-and-payments/README.md), [ai-suggestions](../ai-suggestions/README.md) |
| 4   | Quotes    | The AI drafts; the artist always reviews before anything is sent. Auto-accept only accepts the request.                            | [ai-suggestions](../ai-suggestions/README.md)                                                          |
| 5   | Accept    | No email on accept. One email goes out when the artist sends the reviewed quote.                                                   | [Use case 3](#3-artist-manages-accepted-slots)                                                         |
| 6   | Close     | Requests still pending when an opening closes are declined. A setting decides whether declined clients are emailed.                | [Use case 4](#4-closing-vs-deleting)                                                                   |
| 7   | Openings  | Every open and close mode: scheduled or by hand; slot cap, time limit, whichever first, by hand, or never. Manual override always. | [Use case 1](#1-artist-opens-a-commission-window)                                                      |
| 8   | Followers | Emailed when an opening starts.                                                                                                    | [Use case 5](#5-notifications)                                                                         |
| 9   | Form      | A builder replaces the fixed form. Fields carry prices. It must be easy for non-technical artists.                                 | [form-builder](../form-builder/README.md)                                                              |
| 10  | Terms     | Issue #10 in full: rich text, versions, and the accepted version recorded on each order.                                           | [artist-terms](../artist-terms/README.md)                                                              |
| 11  | Friends   | Profiles created from orders stay hidden until the client claims them.                                                             | [order-a-commission](../order-a-commission/prd.md#visibility-until-claimed)                            |
| 12  | Purge     | Retention per status (completed, cancelled, declined) from `SystemParameters`.                                                     | [commission-purge](../commission-purge/README.md#retention-per-status)                                 |

## Scope

- `apps/art` (artist-facing admin UI, client-facing submission form)
- `apps/api` (extends the existing `commissions`, `commission-types`,
  `commission-pricing` modules)
- Reuses existing infra: S3 uploads (`images.service.ts` + `Storage`), auth,
  and the global `EmailService` (`apps/api/src/infra/email.ts`) — no new email
  module.

Out of scope for this pass:

- Auto-posting the announcement to external platforms (Twitter/Facebook/etc).
  The artist still authors and edits the post content; publishing is deferred.
- Collaboration — a commission belongs to exactly one artist. A future
  `CommissionCollaborator` join table is the right shape when it lands; a
  nullable "assignee" is not.
- Progress-image tracking was folded in (see Use Case 8). Gallery curation is
  handled by repurposing `Project` to group final progress entries, so no
  separate `GalleryItem` model is needed.

## Data model

The schema lives in `apps/api/prisma/schema.prisma`. Per `docs/conventions.md`
that file carries no comments, so the reasoning is here.

### The pipeline

Two entry points lead to the same place — an individual commission, or a
project brief that a group of people join:

```
CommissionOpening ──┐
   (per artist)     │
                    ├──→  Commission (+ CommissionDetail)  →  CommissionProgress
Project ──→ Group ──┘        (one per client)                   (timeline posts)
 (brief)   (members,                                                   │
            shared price)                                              ↓
                                                              Project.artworks
```

There is **no separate request/application model.** An earlier draft had
`CommissionRequest` as a lightweight pre-commission entity, but it duplicated
`Commission` almost field for field (idea, deadline, type/option/addons, quote,
client identity, references). Instead, `CommissionStatus` gained three
pre-production values ahead of the existing pipeline:

```
PENDING → ACCEPTED → DECLINED → NOT_YET_STARTED → QUEUED → SKETCH
        → CONFIRMED → ONGOING → COMPLETED → CANCELLED
```

> **Superseded in part (2026-12-11):** the production statuses
> (`NOT_YET_STARTED` … `ONGOING`) are replaced by `IN_PROGRESS` plus the
> artist's own stages. See [stages-and-payments](../stages-and-payments/README.md).

A client submission creates a `Commission` directly at `PENDING`. Accepting
moves it to `ACCEPTED`; confirming moves it into the production pipeline at
`NOT_YET_STARTED`. "Replace a slot" is two status transitions, not a bespoke
operation.

**A commission does not require an opening.** Both `commissionOpeningId` and
`groupId` are nullable, giving three intake paths into the same pipeline:

| Path | `commissionOpeningId` | `groupId` |
| --- | --- | --- |
| Public submission during an open window | set | null |
| Member of a project group | null | set |
| Private / direct (artist takes it themselves) | null | null |

A private commission is an artist creating one directly — a returning client, a
DM, work agreed off-platform. It skips triage entirely: the artist creates it
straight at `NOT_YET_STARTED` rather than `PENDING`, since there is nothing to
accept or decline. The `PENDING` default only applies to submissions that
arrive through an opening.

Consequences: closing an opening never blocks a private commission (the lock is
only on public submission), private commissions do not count against an
opening's slot cap (they have no opening), and the `auto-accept-commission`
setting is irrelevant to them. The artist still needs a `Client` — resolved by
email against the existing row, or created.

### Commission / CommissionDetail split

`Commission` is the thin wiring record: `status`, `priority`, the artist, the
client, the originating opening, payment method, access code, project.
`CommissionDetail` (1:1) holds everything production-specific: `idea`,
`deadline`, `paymentStatus`, `isHiddenInQueue`, type/option/addons, pricing,
reference assets, and the checklist timestamp chain.

### Multi-artist

The app serves **many artists**, and a commission belongs to exactly one.
`Commission.artistId` is required. `CommissionOpening.artistId` means an
opening is a singleton **per artist**, not globally — one artist being open
says nothing about another. `CommissionFollower` is `@@unique([artistId,
email])`: you follow an artist, not the site.

This replaced an earlier nullable `assignedToId`. Two columns both answering
"whose commission is this" can disagree; one required owner cannot.

**Multi-artist in the schema doesn't by itself make `apps/art` multi-artist**
— the backend being artist-scoped everywhere still leaves open how a
frontend page decides *which* artist it's for. Two options, when this
actually came up (the backend requiring `artistId` broke ~40 frontend call
sites that had implicitly assumed a single site-owner artist): hardcode this
deployment to one artist (cheapest — matches how the site is actually
deployed today, defers the frontend question until a second artist exists)
or build real per-artist routing now. Chosen: **real routing**, via a
`/[artist]` segment keyed by the artist's public **handle**
(`Profile.handle`, the same field the friends app already uses for public
profile URLs — not a new one) — every public route
(`/[artist]`, `/[artist]/commission`, `/[artist]/queue[/[code]]`,
`/[artist]/projects/[id]`) lives under it, resolved once per request by
`/[artist]/layout.tsx` and 404ing on an unknown handle or a handle that
isn't an artist. The site root `/` became an artist picker rather than
gallery content. (Since reversed — see [single-artist](../single-artist/README.md).)

Two things this decision required that didn't previously exist:
- A public **`artists`** module (`GET /artists`, `GET /artists/:handle`),
  since resolving a handle to "is this an artist, and what's their id" has
  to be a real lookup a public page can call without authenticating.
- A public **`GET /commission-types/by-artist/:artistId`**, since the
  existing `/commission-types/mine` is `@CurrentUser()`-scoped (an artist
  looking at their own catalog), not usable for a storefront visitor looking
  at someone else's.

Going multi-artist for real (rather than deferring behind a single hardcoded
owner) also surfaced two bugs that a single-owner deployment had been
masking rather than avoiding: `AssetsService`'s create/update/remove were
gated on global `isAdmin`, meaning an artist who wasn't also the platform
admin could never have managed their own gallery; `ProjectsService`'s
hidden-project visibility had the same shape of bug. Both fixed by adding an
ownership check (`isArtist` / `viewer.id === artistId`) alongside the
existing admin check, rather than replacing it — admin still needs to manage
anyone's.

### Client identity

`Client` (unique `email`, name, preferred contact method, handle) replaces the
per-commission copies of client fields. One person commissioning five times was
previously five diverging copies of their own name and contact details.

`Client.userId` is a nullable link to a real platform account — clients are not
required to authenticate to commission. This model is also what makes prefill
work: look up by email, reuse the row, and a returning client only fills in the
idea, references and deadline.

### Anonymous access

**Clients never log in.** Authorization is the access key alone:
`Commission.accessCode` for your own piece, `CommissionGroup.accessCode` for a
group you're part of. Both are `@unique @default(cuid())`, and the group code is
what lets a member reach the shared project view and everyone else's pieces.

The **anonymous username is a `Client` field, not a browser-only value.** It has
to be server-side: in a group thread, other members must see who wrote a
comment, and `Comment.authorClientId` resolves to a `Client`. What the browser
remembers is the *convenience* — the client sets a display name once and it is
kept locally so they aren't asked again, keyed per access code so a person
holding two codes can present differently in each.

Because clients arrive without an account, `Client.name` is whatever they chose;
it is not verified and must never be treated as identity. Two consequences:

- The access key **is** the credential. Anyone holding a group code can read
  and comment as that group — so group codes must be treated like passwords in
  the UI (no leaking them into URLs that get shared casually, per the same
  reasoning `Commission.accessCode` already follows).
- A returning anonymous client is recognized by access code, not by name. Names
  are not unique and are freely editable.

### Pricing and currency

Money fields are `quote` and `originalQuote` on `CommissionDetail`, with an
explicit `currency` (artists are not all USD). `originalQuote` snapshots the
quote at accept time so the service can detect "the artist changed the price
since accepting" and require an explanation note before the confirmation email
goes out — without persisting the note itself.

The *system estimate* is not stored. It is derived from the
`CommissionType`/option/addon pricing config (as `useCommissionPricingEstimate`
already does client-side); only the artist's manual quote is persisted.

### Roles

Roles are back, as **tables** rather than an enum: `Role` (`key`, `label`,
`no`) plus a `UserRole` join on `(userId, roleId)`. New roles can be added as
data, without a schema migration.

They were previously dropped (`drop_user_role`), leaving `AuthService.isAdmin`
matching a single email from `SystemParameters` — and no artist concept at all,
even though `Commission.artistId`, `CommissionOpening.artistId` and
`Project.artistId` are all required.

Making someone an artist is now an admin action: grant them the `artist` role.

Because it is many-to-many, a user holds **several roles at once** — the site
owner is realistically both `admin` and `artist`. That removes any need for a
hierarchy where one role implies another.

`isAdmin` should move off the email match onto "holds the `admin` role", which
also removes the single-admin-email limitation. The `user` / `artist` / `admin`
rows need seeding, and the role keys belong in a constants file.

### Per-artist configuration

Everything an artist prices or configures is **theirs**, and editable by them
in `apps/art` — not a global catalog. The previous models were all
single-tenant, the same class of bug as the globally-singleton opening:

| Was | Now |
| --- | --- |
| `CommissionType` (global, `key` unique) | per-artist, `@@unique([artistId, key])`, `basePrice` merged in |
| `CommissionTypePricing` (1:1 side table) | dropped — folded into `CommissionType` |
| `CommissionOptionPricing` | `CommissionOption`, per-artist |
| `CommissionAddonPricing` | `CommissionAddon`, per-artist |
| `CommissionRushFeeSetting` (singleton row) | dropped — `UserSetting`, `scope: ART` |

`CommissionTypePricing` was a 1:1 table that always existed for its parent,
which is just columns with extra joins. `CommissionRushFeeSetting` was two
scalars with nothing pointing at them by FK — exactly what `UserSetting` is
for.

`CommissionType.tagId` is no longer `@unique`: two artists can both offer
"Icon" and should share one gallery `Tag`, so the relation is many-to-one and
nullable.

**Currency is the artist's choice**, stored in `UserSetting` and *snapshotted*
onto `CommissionDetail.currency` / `CommissionGroup.currency` at creation.
Snapshotting matters — an artist switching currency must not silently reprice
work already quoted.

Entity lists stay real tables rather than `UserSetting` JSON because
`Commission` holds FKs into them (`commissionTypeId`) and they need referential
integrity. Only settings with no FK pointing at them (rush fee, currency,
payment-method selection) live in `UserSetting`.

**Every money field is a plain integer named without a currency-specific
suffix** (`basePrice`, `minPrice`, `quote`, the rush fee's `feeAmount` in its
`UserSetting` JSON) — never `*Cents`. `Cents` bakes in an assumption that only
holds for 2-decimal currencies like USD; it is meaningless for a currency like
VND, which has no minor unit at all. The integer is always in the smallest
unit of whatever `currency` says, and interpreting it (whether to divide by
100 for display) is a formatting concern, not a schema one.

`CommissionAddon.minPrice` is deliberately a floor, not a fixed price: an
add-on like "Background" is "from $X", and the actual quote for it is set
manually per commission in `CommissionDetail.quote` rather than computed.

### Commission type catalog: from per-artist table back to a global catalog

The per-artist `CommissionType` design above (each artist freely invents their
own `key`/`label`/`basePrice` rows) turned out to be the wrong shape once
artists actually used it: there is no reason two artists' "Icon" types should
be unrelated rows, and letting artists free-type a `basePrice` on the *type*
conflicts with the type also having `CommissionOption`s that are supposed to
be what's actually priced. Reworked to:

| Was | Now |
| --- | --- |
| `CommissionType` per-artist (`artistId`, `key`, `label`, `basePrice`) | `CommissionType` is a **global, admin-curated catalog** (`key` globally unique, no price) |
| (implicit — artist owns the row) | `ArtistCommissionType` — join row an artist uses to enable/disable a catalog entry and order it |
| `CommissionOption` flat per-artist list, `modifierPercent` against the type's `basePrice` | `CommissionOption` scoped to `(artistId, commissionTypeId)`, carries its own `priceMode`/`minPrice`/`maxPrice` — a type's price is *derived from* whichever option(s) the artist configured under it, not stored on the type |

Rendering consequence for `apps/art`'s public commission form: a type with
exactly one enabled `CommissionOption` applies it directly (no picker shown);
a type with several renders a dropdown for the client to choose among them.

`PriceMode` gained a fourth value, `PERCENTAGE`, valid only on
`CommissionAddon` — computed against whichever `CommissionOption` the client
selected (there is no other "base" left to reference, now that types don't
carry a price). It is intentionally *not* a valid mode for `CommissionOption`
itself: an option is the thing other prices are a percentage of, so it has
nothing to reference. `CommissionAddon.minPrice`/`maxPrice` are nullable now
(unused when `priceMode` is `PERCENTAGE`) and a new `percent` column holds the
percentage.

The rush-fee `UserSetting` JSON gained an explicit `enabled: boolean` — it
used to be implicitly "on" whenever a row existed, which gave the artist no
way to configure thresholds/fee ahead of time without it silently applying.

**Known gap, deliberately left for whoever deploys this migration to
production**: unlike `CommissionType`'s old `artistId`+`basePrice` (which
migration `20260827152523_commission_type_catalog_rework` drops safely since
there's currently exactly one artist and its `key`s map 1:1 onto the new
global catalog), the old flat `CommissionOption` rows have **no relation to
any type at all** to backfill from — the old model never had one. Migrating
production's existing 2 example options requires a decision from the artist
about which type(s) they belong under; it isn't something a migration script
can infer.

### Payment methods

`PaymentMethod` is a **global, admin-managed catalog** shaped like the existing
`SocialPlatform` (`key`/`name`/`no`/`active`), so artists select from a fixed
list rather than inventing entries.

An artist's *selection* — which methods they accept, plus their own handle or
account details for each — lives in the generic `UserSetting` table at
`scope: ART`, JSON-encoded in `value`. That is what `UserSetting` is for, and
the details are genuinely per-artist.

Consequences for the service layer:

- The `UserSetting.type` key belongs in a constants file, not inlined.
- `Commission.paymentMethodId` is a real FK to the catalog, but the service
  must validate that *this artist accepts that method* — the DB can no longer
  enforce it, since the selection is JSON.

### Groups and projects

These are two different things that both group commissions, and keeping them
separate is deliberate.

**`CommissionGroup` is the working arrangement.** A group commission: many
clients, many commissions, one artist, one shared agreed price
(`quote`/`currency` on the group). Membership is `CommissionGroupMember`, a
join on `(groupId, clientId)` — which is only possible because `Client` is now
a real model with stable identity. `Commission.groupId` is nullable, so a solo
commission is simply one with no group.

Visibility inside a group is **total**: any member can read any commission in
the group, *including its quote*, and comment on it. That is intentional —
a group commission has one price everyone is party to. Access is granted by
membership (your `Client` row is in the group) plus the group's own
`accessCode`, mirroring `Commission.accessCode`. This is the one rule the
schema cannot enforce, so the service layer must.

**`Project` is the originating brief, not a post-hoc showcase.** It is created
*first*, and everything else forms around it:

```
admin creates Project ("a card deck, each card is one of our characters")
        → people who want in join            → CommissionGroup
        → each member's individual piece     → Commission (+ CommissionDetail)
        → shared visibility and comments     → CommissionProgress + notes
        → finished pieces attach back        → Project.artworks
```

`Project.brief` (Json, same rich-text shape as `Commission.idea`) holds the
general concept — "a collection of hexagons, each containing a member of our
group". That is the thing people are agreeing to join, so it has to exist
before the group does.

`CommissionGroup.projectId` is nullable in both directions of use: a group that
formed around a project points at it, and an ad-hoc group commission with no
formal project simply doesn't. A project can likewise exist with no group yet.

Finished work still attaches back to the project via
`CommissionProgress.projectId` (`Commission.projectId` was removed), so a
project is both the brief up front *and* the collected set of final artworks at
the end. That is what makes a separate `GalleryItem` model unnecessary — the
finished artwork *is* a progress entry.

`Project.isHidden` **defaults to `true`.** A project now exists from the moment
the idea is proposed, long before there is anything to show, so it must not be
publicly visible by default. The old default of `false` came from the
superseded model where a project was assembled only after the work was done.

`Project.artistId` is required, for the same reason openings and commissions
are artist-scoped: in a multi-artist app an unowned project is ambiguous.

Note that `Project.isHidden` and `CommissionDetail.isHiddenInQueue` are now
cleanly distinct: one hides a finished gallery set, the other hides an
in-flight commission from the public queue.

### Progress timeline

`CommissionProgress` is one timestamped entry per update: optional `title`,
rich-text `body` (Json, same as `idea`), **multiple** `images`, and a
`visibility` reusing `CommissionNoteVisibility`.

Delivered artwork is **not** a separate field. An earlier draft had
`deliverableAssets` alongside `referenceAssets`; the final artwork is simply a
progress entry with `isFinal: true`. `CommissionDetail.deliveredAt` records
when.

`CommissionProgress` has no `authorId`: with one artist per commission the
author is always `commission.artist`, so the column would add a way for the
record to disagree with its owner and no behaviour a join doesn't give. It
comes back with collaboration.

**Implementation note**: `SLOT_CAP` auto-close isn't a cron job or a client-
side check — it's wired directly into `CommissionsService.updateStatus`.
Every status transition calls `CommissionOpeningsService.maybeAutoCloseForSlotCap`,
which counts commissions past triage (`ACCEPTED` and beyond — `PENDING`,
`DECLINED`, and `CANCELLED` don't count, since those haven't taken a slot or
gave theirs back) against the opening's `slotCap` and closes it the moment
the count is reached. This means the cap is enforced at the exact place a
slot gets taken, not on a delay.

**Implementation note on the OpenAPI pipeline**: a controller method
returning `Promise<X | null>` decorated with
`@ApiOkResponse({ type: X, nullable: true })` produces a `oneOf` response
schema that Orval's validator rejects outright, with an error that doesn't
name the offending endpoint. No endpoint in this codebase does this for a
reason: "might not exist" is always either a 404 or a nullable *property*
nested inside a DTO (`CommissionPricingDto.rushFee`), never a nullable
top-level response. `commission-openings/current` and `clients/lookup` hit
this and were fixed by switching to 404, matching the existing convention.

**Implementation note on deletion (Use Case 4)**: `CommissionStatusHistory`
is the one child relation off `Commission` without `onDelete: Cascade` (it's
an audit log — that was deliberate). A plain `commission.delete()` would
throw a foreign-key error the first time it ran against a commission with
any status history, i.e. almost every real one. `CommissionsService.remove`
deletes the history rows first, in the same transaction. Deleting the
uploaded reference images needed a second fix: `CommissionDetail.referenceAssets`
stores full public URLs (`Storage.getPublicUrl(key)`'s output), not raw
keys, so there was no way to call `Storage.deleteObject` (which needs a key)
without first reversing that — `Storage.getKeyFromUrl` does that, returning
null for anything that isn't one of the app's own object URLs (a
client-pasted external reference link), which the caller then just leaves
alone rather than trying to delete.

### Comments

`CommissionNote` became **`Comment`**: every "card" in the app has its own
comment section, Trello-style. It attaches to exactly one of four subjects via
nullable FKs:

| Subject | Discussion about |
| --- | --- |
| `projectId` | the overall brief — "should the hexagons be uniform?" |
| `groupId` | the group arrangement — scheduling, shared price |
| `commissionId` | one member's piece as a whole |
| `progressId` | one specific WIP post |

Nullable FKs were chosen over a polymorphic `subjectType` + `subjectId` (the
pattern `Notification` uses). Polymorphic has no referential integrity and no
cascade, so deleting a progress entry would silently orphan its comments —
the same class of leak as the S3 orphans this feature already had to fix. With
real FKs, `onDelete: Cascade` means a card and its discussion disappear
together.

The cost is that "exactly one subject is set" cannot be expressed in Prisma's
schema DSL, so the service layer must enforce it.

**`authorClientId` identifies which client wrote it.** `authorRole`
(`ARTIST` | `CLIENT`) alone was sufficient when a commission had exactly one
client, but a group has many, and "some client said this" is useless in a
shared thread. The artist side stays derivable from the subject's owning
artist, so there is no `authorId` — same reasoning as `CommissionProgress`.

`authorRole` also replaced inferring the author from `authorId === null`, which
was destined to break: `authorId` also went null when an artist's `User` was
deleted, making a deleted artist's note indistinguishable from a client's.

The enums were renamed `CommissionNoteVisibility` → `Visibility` and
`CommissionAuthorRole` → `AuthorRole`, since neither is commission-scoped
anymore (`Visibility` is also used by `CommissionProgress`).

Service-layer rules the schema cannot express:

- Exactly one subject FK is set.
- A client may only comment where they have access — their own commission, or
  any commission/progress in a group they belong to — and only on
  `CLIENT`-visible subjects. Their comment is forced to `authorRole: CLIENT`
  with their own `authorClientId`, regardless of input.
- `INTERNAL` comments are artist-only scratch notes and are never returned on
  any client-facing read.

### Why `CommissionStatusHistory` stays separate from `CommissionProgress`

Both are "a timestamped thing on a commission", but they are written by
different actors for different readers:

- **Written by whom.** `CommissionStatusHistory` is written automatically on
  every status change, in the same transaction as the update. Progress entries
  are authored deliberately by the artist. Merging them forces one of two bad
  outcomes: every internal transition spams the client timeline, or the artist
  must hand-write a post for each one (they won't).
- **What you can ask it.** History has typed `fromStatus`/`toStatus` columns,
  so "when did this reach CONFIRMED", "how long in SKETCH", "who declined it"
  are plain queries. A progress `body` is rich-text Json and cannot answer
  those. The admin view already renders those arrows.
- **Who it names.** History keeps `changedById` — an audit log's whole point is
  the actor, and an admin acting on a commission genuinely is not the owning
  artist. Progress deliberately has no author.
- **Who reads it.** History defaults to internal; progress defaults to
  `CLIENT`.

The client-facing timeline is therefore a **merged read**: query both, union by
`createdAt`, and filter history down to a small allowlist of client-meaningful
transitions. One rendered timeline, without forcing one table to do two jobs.

The rejected alternative was a single `CommissionEvent` table with a type
discriminator, which leaves `fromStatus`/`toStatus` null on every post and
`body`/`images` null on every status row — and makes the audit trail harder to
trust.

## User Stories

1. As an **artist**, I want to configure a commission opening (open now or
   scheduled, and an end mode — manual toggle, slot cap with optional
   duration, or indefinite) so that I control exactly how and when I accept
   new requests.
2. As an **artist**, I want to review incoming requests in either a card or
   table view, sortable by first-come-first-serve, custom priority, or
   deadline, so that I can triage the way that fits how I work.
3. As an **artist**, I want to accept or decline a request with an undo option
   so that I can move quickly without fear of an irreversible mistake.
4. As an **artist**, I want to review the AI-drafted quote for each accepted
   slot, edit it, and send it as the one email the client gets, and replace a
   slot from the pending/declined pool, so that I can finalize who I'm
   actually working with without anything going out unchecked.
5. As an **artist**, I want to delete a submission and have its uploaded S3
   reference image deleted with it, so that declined work doesn't leave
   orphaned files in storage.
6. As an **artist**, I want to take private commissions directly, without an
   opening, so that DM and off-platform work lives in the same system.
7. As a **client**, I want to submit a request (idea, reference image or URL,
   contact handle, optional deadline) during an open window so that I can be
   considered without having to DM the artist.
8. As a **client**, I want to **use the app without logging in** — just my
   access key — and I want the browser to remember the anonymous username I
   set, so that I can take part in a commission or group without creating an
   account, and my comments still show a name people recognize.
9. As a **group member**, I want to see and comment on every piece in the
   project, including the shared price, so that we can coordinate a collection
   we're commissioning together.
10. As a **client**, I want to follow an artist by email so that I hear when
    they open commissions.

## Use Cases

### 1. Artist opens a commission window

Each opening has its own open and close settings; nothing is fixed globally.

| Setting  | Choices                                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Open     | **Now**, or **at a scheduled time** (opens on its own)                                                                          |
| Close    | **By hand**, **when N slots are taken**, **at a set time**, **slots or time, whichever comes first**, or **never** (indefinite) |
| Override | The artist can always open early or close early by hand                                                                         |

- Data: `endMode` becomes `MANUAL | SLOT_CAP | TIME_LIMIT | SLOT_CAP_OR_TIME |
INDEFINITE`, and `slotCapEndsAt` is renamed `closesAt` and used by
  `TIME_LIMIT` and `SLOT_CAP_OR_TIME`.
- A scheduler tick (`POST /cron/openings/tick`, every 5 minutes through the
  existing `infra/modules/scheduler`) opens due `SCHEDULED` openings and closes
  `OPEN` ones past `closesAt`. The slot-cap close stays where it is, after
  each status change.
- Opening, by tick or by hand, triggers the follower email (use case 5).
  Closing, by any route, triggers decline-at-close (use case 4).
- The announcement post content stays the artist's to write; posting to other
  sites is still out of scope.

Indefinite mode gets a different review UI — no slot countdown, no forced end
date.

### 2. Artist triages incoming submissions

Card view (name, contact handle, reference image, idea, estimate, actions) or
table view (name, contact method, deadline, estimate, idea, reference,
actions). Both are needed; only the table exists today.

A reference image falls back to a linked URL with a tooltip when the client
supplied a URL instead of uploading.

Three sort modes: first-come-first-serve, custom priority (artist-defined, via
`Commission.priority`), and by-deadline (undated items fall back to submission
time). Three tabs — Pending, Accepted, Declined — driven by `status`.

Accept/decline take effect immediately with **no confirmation dialog**; an undo
button is the safety net. A decline email (when the setting in use case 4 is
on) is queued, not sent, so an undo before the job runs cancels it.

With **auto-accept** on, a submission lands at `ACCEPTED` instead of
`PENDING`. That only accepts the request: the quote is still drafted by the
AI and reviewed by the artist before it is sent.

### 3. Artist manages accepted slots

Accepting sends **no email**. On accept, the AI drafts this order's stages,
quote and deadline ([ai-suggestions](../ai-suggestions/README.md)); the draft
waits on the order detail.

The artist reviews the quote (price, stages, payment steps from their policy,
deadline, an optional note), edits anything, and presses **Send quote**. That
is the one email the client gets about acceptance. Sending moves nothing
forward on its own; the order goes to `IN_PROGRESS` and its first stage when
the client agrees (by replying on the order page) or when the artist marks it
agreed after a DM.

- **Replace** swaps an accepted slot for someone from the pending or declined
  pool.
- **Editing a quote after it was sent** requires a note, and sends an updated
  quote email.
- The separate "Send Confirmation Email" action and the unused accepted-slots
  table are retired; the quote email replaces them.

Artists commonly agree terms over DM. Both paths are supported; the app does
not force the client to reply on the order page.

### 4. Closing vs deleting

**Closing an opening declines what was not picked.** When an opening moves to
`CLOSED` (by hand, slot cap, time limit or tick), every commission of that
opening still at `PENDING` moves to `DECLINED`, with a status-history note
"Declined when the opening closed".

- Setting `art.commission.declineemail` (per artist, default off) decides
  whether declined clients get an email. It applies to every decline, by hand
  or at close. This setting covering manual declines too is an
  interpretation; the decision was made for the close case.
- Accepted and in-progress commissions are untouched by closing.
- Declined commissions are purged on their own retention timer
  ([commission-purge](../commission-purge/README.md#retention-per-status)).

**Deletion is always a deliberate per-item action.** Deleting a submission
removes the record _and_ its uploaded S3 reference image via
`storage.deleteObject`, so no orphaned objects are left in the bucket.

### 5. Notifications

| Event                            | Who                                                     | Email                                            |
| -------------------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| Opening starts (tick or by hand) | the artist's followers                                  | "Commissions are open", with an unsubscribe link |
| Request submitted                | the artist (notification email setting)                 | existing                                         |
| Request accepted                 | nobody                                                  | none                                             |
| Quote sent                       | the client                                              | the reviewed quote                               |
| Request declined                 | the client, only if `art.commission.declineemail` is on | polite decline                                   |
| Delivered                        | the client                                              | existing                                         |

- Follower emails go through the process queue in batches, at most
  `art.followers.batchsize` (system parameter) per run, and only once per
  opening (`CommissionOpening.followersNotifiedAt`).
- Unsubscribing uses the existing `CommissionFollower.unsubscribeToken`.

### 6. Client submits a request

During an open window the client picks a commission type, then fills that
type's form, built by the artist in the
[form builder](../form-builder/README.md), and accepts the artist's current
[terms](../artist-terms/README.md) version. No account required. A returning
client identified by email gets their details prefilled and only fills in
what's new.

When no opening is open, the commission page says so, shows the next
scheduled opening if there is one, and offers the follow-by-email box instead
of the form. The submit endpoint already refuses with 403 in that state.

### 7. Artist takes a private commission

The artist creates a commission directly, with no opening involved — a
returning client, a DM, something agreed off-platform. It starts in production
rather than triage, and is unaffected by whether the artist's opening is
currently open, closed, or has never existed.

### 8. Artist posts progress

The artist posts timestamped updates with multiple images to the commission's
timeline, marks one final on delivery, and the client can reply to individual
entries.

## Migrations

Applied, in order:

1. `20260827033240_commission_status_add_intake_values` — adds `PENDING`,
   `ACCEPTED`, `DECLINED` to `CommissionStatus`. Split into its own migration
   because Postgres cannot use a new enum value in the same transaction that
   adds it.
2. `20260827033249_commission_opening_client_roles` — the bulk of this
   feature's schema. See "The production incident" below — this file is not
   what a plain `prisma migrate diff` would generate; it was hand-rewritten
   after a real failed production deploy.
3. `20260827033300_seed_roles_and_backfill_users` — grants every existing
   `User` the `user` role, and `admin` + `artist` to whoever matches
   `SystemParameters['admin.email']`.
4. `20260827040008_commission_addon_price_mode` — adds `PriceMode` +
   `CommissionAddon.maxPrice`.

### The production incident, and what it changed about how migrations get written here

The user ran `bunx prisma migrate deploy` against production directly and
migration 2 failed: `column "artistId" of relation "CommissionType" contains
null values`. Production had a real, established site with 32 real users and
4 real `CommissionType` rows (the artist's actual catalog, `ICON`/`HALF_BODY`/
`FULL_BODY`/`SKETCH_PAGE`) — the migration, as a plain schema-diff would
generate it, had no backfill logic for turning `artistId` from nullable to
`NOT NULL` on a non-empty table.

**First wrong assumption: "Postgres rolled it back cleanly."** Checking
`CommissionType`'s columns directly showed the old shape, which looked like
confirmation of a full transactional rollback. It wasn't — it was only
consistent with *one* explanation among several. The actual mechanism: this
database connection does not run a migration's SQL as one all-or-nothing
transaction. Statements commit individually as they succeed. `CommissionType`
happened to be the exact statement that failed, so everything *before* it in
file order (4 `CREATE TYPE` enums, `Commission`'s entire column migration —
trivially safe since `Commission` had 0 rows —, and several `DROP CONSTRAINT`/
`DROP INDEX` statements) had already committed and stayed committed.
Everything *after* it (all the new `CREATE TABLE`s, the old-table drops,
indexes, foreign keys) had never run.

This was only discovered because a second migration attempt — this time
against the corrected file, which naively started with `CREATE TYPE
"Visibility"` again — failed immediately with `type "Visibility" already
exists`. That contradiction is what forced a full re-audit instead of trusting
the first (wrong) read of the evidence.

**The fix wasn't a backfill script — it was making the migration idempotent.**
A production database can end up in a bespoke partially-applied state that no
`prisma migrate diff` output anticipates, and that state is specific to
whichever statement happened to fail. Rather than hand-write a one-off "resume
from exactly here" patch (fragile, and wrong for a fresh install or CI), the
migration file itself was rewritten so every statement is safe to re-run
regardless of what already succeeded:

- `CREATE TYPE` wrapped in `DO $$ BEGIN ... EXCEPTION WHEN duplicate_object
  THEN NULL; END $$;` (Postgres enums have no `IF NOT EXISTS`).
- Every `CREATE TABLE`, `CREATE INDEX`/`CREATE UNIQUE INDEX`, `DROP TABLE`,
  `DROP TYPE` gained `IF NOT EXISTS`/`IF EXISTS`.
- Every `DROP CONSTRAINT`, `DROP INDEX`, `DROP COLUMN` gained `IF EXISTS`;
  every `ADD COLUMN` gained `IF NOT EXISTS`.
- The backfill itself (artist lookup via `SystemParameters['admin.email']`,
  `basePrice`/`label` recovered from the tables being dropped, `CommissionType`/
  `CommissionOption`/`CommissionAddon`/rush-fee data carried into their
  replacements before the source tables are dropped) stayed as designed —
  see the per-model sections above for why each backfill choice was made.

**Second wrong assumption, caught only by rehearsal: a fresh install has no
`User` rows at all.** The admin account is never seeded — it's created only by
logging in via Google OAuth. But an *older* migration
(`commission_type_tag_refactor`) hardcodes 4 `CommissionType`/`Tag` rows
directly into its own SQL, so they exist on every fresh database regardless.
The first local rehearsal (production-shaped data, an admin user already
present) passed. A second rehearsal against a genuinely fresh install failed:
the backfill's admin lookup found no match, and a safety check that was
supposed to fail loudly on that case did exactly that. The fix: on a fresh
install, those 4 hardcoded rows are placeholder data nobody could ever have
used (the per-artist model didn't exist before this migration), so they are
deleted rather than the migration failing — `DELETE FROM "CommissionType"
WHERE "artistId" IS NULL` after the real backfill attempt, same for `Project`.

**Verification approach, since this ran against a database with real users:**
before touching production, the exact SQL was rehearsed against a local
database seeded to match production's real data shape (4 types, 2 options, 2
addons, 1 rush-fee row, an admin user) — the DB was queried afterward to
confirm every value, not just to check for absence of an error. That rehearsal
caught a real bug (`CommissionAddon.priceMode`/`maxPrice` referenced in this
migration before a *later* migration actually adds those columns) before it
ever reached production. After the actual production deploy, the same
verification query ran again directly against production and confirmed every
value landed correctly, all 32 users intact, old tables gone.

**Takeaway for future migrations against this database:** never trust
`applied_steps_count`/`finished_at` in `_prisma_migrations`, or a superficial
column check, as proof of what a failed migration did or didn't do — audit
every enum, table, column, constraint, and index the migration touches,
directly. Assume statement-level autocommit, not whole-file transactionality,
unless proven otherwise for this specific connection. When a migration must
run against a database with real data, rehearse it against a copy of that
data locally and verify actual values, not just success/failure.

## Grounding

No new external integrations.

- Email → existing global `EmailService`.
- Images → existing presigned-upload path; deletion goes through
  `Storage.deleteObject` so S3 objects actually go away.
- Auth/admin gating → moves from `SystemParameters['admin.email']` to the
  `admin` role (see Roles); the code cascade must update
  `AuthService.isAdmin` accordingly.

## Open items

- 2026-12-11 decisions are tracked as GitHub issues under roadmap milestone M4;
  each issue links back to the spec section it builds.
- Rename this spec folder to `commission-opening/` to match the model name.
- `Commission.artistId` is required, but the current public `POST /commissions`
  has no artist in scope. The submission route must become artist-scoped
  (resolved through the opening being submitted to).
- Enforcing "one active opening per artist" is a service-layer check; Prisma's
  schema DSL cannot express the partial unique index.
- `AuthService.isAdmin` still checks the email parameter, not the `admin` role
  — switch it during the code cascade.
- `prisma/seeds/core/commission-pricing.ts` seeds the now-dropped
  `CommissionTypePricing`/`CommissionOptionPricing`/`CommissionAddonPricing`/
  `CommissionRushFeeSetting` models. `task db:seed` is broken until this is
  rewritten for per-artist `CommissionType`/`CommissionOption`/
  `CommissionAddon`, plus a role-seeding step (roles are currently seeded only
  by migration 3, not by `seedCore`).
- Role keys (`user`/`artist`/`admin`) should move into a constants file
  (`docs/conventions.md`: "Literals go in `constants/`") once the code cascade
  touches auth.
