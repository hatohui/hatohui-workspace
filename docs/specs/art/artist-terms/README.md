# Artist terms

Decided 2026-12-11 (see the decision log in
[`../commission-open/prd.md`](../commission-open/prd.md#decision-log-2026-12-11)).
Covers the terms half of issue #10 in full; the form half is
[`../form-builder/`](../form-builder/README.md).

## Problem

The order form's "I accept the terms of service" checkbox links to the FAQ
page, and no terms text exists. Nothing records what a client agreed to.

## Decisions

- **Each artist writes their own terms** in rich text (headings, bold,
  italics, lists, links), split into sections such as Payment, Refunds,
  Usage rights, Revisions.
- **Sections can be switched off** without deleting them.
- **Every publish is a new version.** Versions are never edited after
  publishing; the artist sees the full history and can compare a version with
  the one before it.
- **Preview before publishing,** as the client will see it.
- **A commission type may use its own terms** instead of the artist's default.
- **Each order records the version the client accepted,** with the time. The
  order page and the artist's order detail link to exactly that version, so a
  later edit never changes what a past client agreed to.
- **Acceptance is required to submit.** The terms acceptance block in the
  form builder shows the terms inline (expandable) and blocks submit until
  ticked. The FAQ link is removed.
- **A starter template** (payment, refunds, usage rights, revisions) is
  offered to artists with no terms yet, so non-technical artists don't start
  from a blank page.

## Data model

```text
ArtistTerms          id, artistId, commissionTypeId?, currentVersionId?
ArtistTermsVersion   id, termsId, number, sections Json, publishedAt
Commission           + termsVersionId?, termsAcceptedAt?
```

`sections` stores each section's title, body (rich text JSON, same format as
the About page editor) and enabled flag. The purge keeps `termsVersionId` and
`termsAcceptedAt`, since they are the record of the agreement.

## Screens

- Terms editor (artist): sections, rich text, enable switch, preview,
  Publish, version history with compare.
- Terms block on the public order form.
- "Terms you accepted" view from the client order page.
