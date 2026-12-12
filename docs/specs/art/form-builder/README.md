# Order form builder

Decided 2026-12-11 (see the decision log in
[`../commission-open/prd.md`](../commission-open/prd.md#decision-log-2026-12-11)).
Covers the form half of issue #10; the terms half is
[`../artist-terms/`](../artist-terms/README.md).

## Problem

The order form is hard-coded: type, option, add-ons, rush, references,
contact, gallery consent, passcode, hide from queue and terms. Every artist
asks the same questions, and pricing lives in a separate table
(`CommissionOption`, `CommissionAddon`, the rush fee setting) that the form
reads. The estimate is also recomputed in the browser.

## Decisions

- **The builder replaces the fixed form.** Every question is a field in a
  form the artist builds. Today's form becomes the default template every
  artist starts from.
- **One form per commission type,** with a default form used by any type that
  has none. The client picks a type first (with its examples), then fills that
  type's form.
- **Fields carry prices.** A choice, checkbox or number field can change the
  estimate. The type's own base price is the starting point. The estimate is
  computed on the server from the answers; the browser only displays it.
- **Built for non-technical artists.** This is a design rule, not a nice-to-have:
  - plain words: "Question", "Choices", "Adds $10", "Adds 20%", never "field",
    "validation", "schema";
  - ready-made blocks ("Size", "Background", "Characters", "Deadline",
    "Reference images") that drop in already priced and labelled;
  - a live preview of the client's form, with the estimate updating as the
    artist edits prices;
  - undo, and a draft that is only shown to clients when the artist presses
    Publish.
- **Some blocks are required.** Contact, reference images, gallery consent
  and terms acceptance can be relabelled and moved but not deleted, because
  the queue, the purge and the terms record depend on them. This is an
  interpretation of "replace": everything is in the builder, but the system
  blocks cannot be removed.

## Field types

| Type                           | Can carry a price | Notes                                              |
| ------------------------------ | ----------------- | -------------------------------------------------- |
| Short text, long text          | no                |                                                    |
| Single choice, multiple choice | yes, per choice   | dropdown or cards with an image                    |
| Checkbox                       | yes               |                                                    |
| Number                         | yes, per unit     | for example "Extra character: +$15 each"           |
| Date                           | yes, as rush      | rush fee when the date is sooner than N days       |
| Image upload                   | no                | system block "Reference images"                    |
| Contact                        | no                | system block                                       |
| Gallery consent                | yes, private fee  | system block, replaces `art.commission.privatefee` |
| Terms acceptance               | no                | system block, see artist terms                     |

Each field has: label, help text, required, and simple limits (max length,
max files, min/max number). Limits are shown to the artist as plain sentences
("Up to 5 images").

## Pricing

```text
estimate = type base price
         + sum(fixed amounts of chosen choices and ticked checkboxes)
         + sum(per-unit amount × number)
         + rush amount (if the date is inside the rush window)
         + percent amounts, applied last to the subtotal
```

- The live estimate (`POST /order-forms/estimate`) prices a half-filled
  form; the submit checks every required answer and stores the same estimate.
- The first date question's answer is the order's deadline.
- A choice may be "from $X" (a floor) instead of a fixed amount. The estimate
  then shows a range, as add-ons do today.
- The AI order draft and the artist's quote start from this estimate
  ([`../ai-suggestions/`](../ai-suggestions/README.md)).

## Data model

```text
OrderForm         id, artistId, commissionTypeId?, status (DRAFT|PUBLISHED), version,
                  publishedAt?
OrderFormField    id, formId, kind, label, help, required, position, config Json,
                  systemKey? (IDEA|CONTACT|REFERENCES|GALLERY_CONSENT|TERMS)
OrderFormChoice   id, fieldId, label, imageUrl?, priceMode, amount, maxAmount?,
                  position
CommissionDetail  + formId, formVersion, answers Json (snapshot of labels and prices)
```

- Each scope (a type, or the default form) has at most one DRAFT. Publishing
  copies the draft into a new PUBLISHED row with the next `version`, so old
  rows stay as orders placed against them.
- "Your idea" is a system block too (IDEA), since every order needs one.
- A new draft starts from the live form, or, before the first publish, from
  today's form built from the artist's options, add-ons, rush fee and
  private fee.
- Publishing bumps `version`. An order stores the answers with the labels and
  prices as they were, so editing a form never rewrites old orders.
- `CommissionOption`, `CommissionAddon` and the rush fee setting are migrated
  into the default form of each type and then retired. The move happens the
  first time an artist's forms are read: their default form and one form per
  priced type are published as version 1. The old tables stay until the
  public form reads the new forms (#124). `CommissionType` keeps
  its base price and examples.

## Screens

- Form builder (artist): block library, question list, price editor per
  choice, live client preview with estimate, Publish.
- Public order form, rendered from the published form.
- Order detail (artist): answers shown as the client saw them.
