# Order a commission — identity and contact points

Implements [`../flows/order-a-commission.bpmn`](../flows/order-a-commission.bpmn).
Builds on [`../commission-open/prd.md`](../commission-open/prd.md), which owns
the `Client` model, submission and the anonymous access-code model.

## Problem

A commissioner who isn't logged in typed a name and email on every order, and
`Client` held a single `preferredContactMethod` + `contactHandle`. The rest of
the platform already has a public identity with contact points — the friends
app's `Profile` (`handle`, `socialMedias`, claimable via `userId`) — and the two
never met: an art commissioner had no presence anywhere else, and a friends
profile's socials were invisible to the artist.

## Decisions

- **The identity is `Profile`, not `Client`.** `Profile` is "the record every
  app in the workspace points at" (see
  [`../../friends/profile-model/PRD.md`](../../friends/profile-model/PRD.md)).
  `Client` stays the art-side record — email, commissions, groups — and gains a
  nullable `profileId`. It is not unique: one person may commission under two
  emails.
- **Contact points are `Profile.socialMedias`**, keyed by the platform's
  display name (`SocialPlatform.name`) — that is how the friends app already
  writes and renders them, so the art side follows it rather than forking the
  shape.
  A new contact entered while ordering is written back to the profile, so the
  friends app sees it too. `email` is a pseudo-platform: the value is
  `Client.email`, and it is never written into `socialMedias`.
- **Each commission snapshots the contact it was placed with**
  (`CommissionDetail.contactPlatform` / `contactValue`). Editing a profile later
  must not change how the artist was told to reach someone for an existing
  order.
- **`Client.preferredContactMethod` / `contactHandle` are kept, derived.** They
  are written from the chosen contact point (`X (Twitter)` → `TWITTER`,
  `Discord`, `Telegram`, `email`, anything else → `OTHER`) so the artist-side screens keep
  working unchanged. Removing them is a follow-up once those screens read the
  snapshot instead.

## Identity resolution on submit

| Situation                                  | Identity used                                                                                                                                                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Logged in, has a profile                   | Their own profile                                                                                                                                                                                                              |
| Logged in, no profile (skipped onboarding) | None — they opted out of a public persona; contact goes on the snapshot only. The form skips the "pick a saved contact point" step and asks for a contact directly, as for a new identity, but nothing is written to a profile |
| Anonymous, confirmed a suggested match     | The matched profile. Its existing fields are never overwritten; a new contact is added only to an **unclaimed** profile, and only for a platform it has no value for                                                           |
| Anonymous, no match / said "not me"        | A new unclaimed profile (`addedById` null), handle from the typed handle or name via the platform's `generateUniqueHandle`                                                                                                     |

The handle suffix follows the platform's existing generator (`luke`, `luke_2`)
rather than the diagram's `luke1`, so handles look the same whichever app
created them.

## Similar-identity detection

`POST /clients/identity-match` (POST so the email never lands in a URL or
access log). Matches, in order: the profile behind a `Client` with that exact
email, an exact handle, an exact case-insensitive display name. Returns at most
three profiles in the public shape the friends directory already exposes — no
email, no client id.

The UI must not signal that matching happens: no spinner, no placeholder, no
"checking…". The suggestion appears only once a match exists, after the user
stops typing.

**Accepted risk:** anyone can pick "that's me" for someone else's profile.
There is no verification, by decision — the storefront is not an official
channel. What limits the damage: the matched profile's fields are never
overwritten, a claimed profile is never written to, and the directory data
shown is already public.

## Claiming on Google login

Google verifies the email, so on every login any `Client` with the user's email
is linked (`Client.userId`, if the user has no linked client yet), and its
profile is claimed:

- **User has no profile** → the unclaimed profile gets `userId`. Same one-way
  claim as `ProfilesService.claim`.
- **User already has a profile** → the client moves onto the user's profile,
  contact points the user doesn't already have are copied over, and the
  leftover unclaimed profile is deleted — unless the friends app still
  references it (a birthday, an `addedById`, or another client), in which case
  it is left alone.

Name or handle matches never claim anything; only a verified email does.

## Signing in by email link

The thank-you screen offers "Email me a sign-in link" beside Google. Opening
the link proves the email the same way Google does, so the same claim runs.

- `POST /auth/email-link` takes an email, or the order's private `accessCode`
  (the link then goes to that order's email, which the API never returns). It
  answers 204 whether or not the email has an account or orders.
- The link points back to the site that asked (only origins in `CORS_ORIGIN`)
  at `/auth/email?token=…`. Only the token's SHA-256 is stored.
- A link works once, for 15 minutes. Requests are limited per email and per IP
  (`auth.constants.ts`).
- `POST /auth/email-link/verify` signs the person in, creating an account for
  that email if none exists, and returns where to go next: the order for an
  order's link, otherwise the queue.
- Google sign-in later links to that same account when Google confirms the
  email.
- `POST /commissions` returns the new order's `accessCode` to the submitter, so
  "Open my order" opens that one order.
- The sender is the system parameters `art.signin.senderemail` and
  `art.signin.sendername` (scope `ART`).

## Finding your order

From 2026-12-13 (issue #127) the queue no longer looks orders up by a typed
email, because anyone could type anyone's email. Clients find their orders by
signing in.

- Every commission gets a random six-letter `publicCode`, unique per artist.
  The queue shows it instead of the client or the private `accessCode`; it
  never opens an order. Existing rows were given one by the migration.
- `POST /commission-access/lookup` is gone.
- `GET /commissions/mine?artistId=` (signed in) returns the client's orders
  with that artist, matched by the account or by its email, split into
  `active` (accepted or in the queue, with their queue place), `waiting`
  (requests waiting on the artist) and `delivered`. Each carries its
  `accessCode`, so the signed-in client opens their order straight from the
  queue.
- The queue page shows "Find my order" to guests: Google, or an email sign-in
  link that comes back to the queue. Signed in, it shows My orders above the
  queue, the client's own queue cards marked "Yours", and "Switch email", which
  signs out and opens Find my order again.
- Queue cards that someone gave a passcode still open with it, as before.
- Each queue card and order shows progress in five steps: Queued, Sketch,
  Line art, Colour, Delivered (`progressStep` of `progressStepCount`).

## Before the form: is the artist open?

The flow starts with a check the diagram did not have. With no `OPEN`
opening, `/commission` shows "Commissions are closed", the next scheduled
opening if any, and the follow-by-email box. The identity and form steps are
not shown, and `POST /commissions` refuses with 403 as it does today.

## The form itself

From 2026-12-11 the fields after "select commission type" come from the
artist's published form for that type
([form-builder](../form-builder/README.md)). The identity and contact steps in
this spec become the builder's required **Contact** block, and the order also
records the accepted [terms](../artist-terms/README.md) version.

## Visibility until claimed

Decided 2026-12-11. A profile created from an order (unclaimed, `addedById`
null, made by the art app) is **hidden** until a Google sign-in claims it:

- not listed or searchable in the Friends directory, and not in the social
  graph;
- not offered by similar-identity detection on a name or handle match. Only an
  exact email match (the profile behind an existing `Client` with that email)
  is still suggested, which closes the "anyone can pick that's me" risk for
  name and handle matches;
- shown as soon as it is claimed, under the owner's normal Friends visibility
  settings.

Data: `Profile.hiddenUntilClaimed Boolean @default(false)`, set to true on
profiles the art app creates, cleared on claim. Existing unclaimed
art-created profiles are backfilled to hidden.

## Consequences

- Commissioners appear in the friends directory only after they claim their
  profile. (Before 2026-12-11 every commissioner was listed automatically.)
