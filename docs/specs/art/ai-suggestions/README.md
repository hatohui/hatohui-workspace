# AI suggestions (AWS Bedrock)

Decided 2026-12-11 (see the decision log in
[`../commission-open/prd.md`](../commission-open/prd.md#decision-log-2026-12-11)).
Uses the existing `ai` module (`apps/api/src/modules/ai`), which already calls
Bedrock's Converse API with a tool schema, a fallback model and a per-minute
limit.

## Rule that covers every suggestion

**Nothing an AI writes reaches a client without the artist reviewing it.**
Suggestions are stored as drafts beside the real record and only become real
when the artist accepts or edits them. A quote is sent only by the artist
pressing Send on the reviewed quote.

## Three kinds of suggestion

| Kind         | Trigger                                                    | Input                                                                                                                          | Output                                                                      |
| ------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| Per type     | artist asks while creating or editing a commission type    | type name and description, example images' tags                                                                                | stage list and payment steps for that type                                  |
| From history | artist opens the stage editor and has ≥ 5 completed orders | the artist's own completed orders: stages used, time per stage, quotes per type                                                | adjusted stage list, typical time per stage, typical quote range per type   |
| Per order    | a request is accepted (by hand or by auto-accept)          | the order's form answers, references (tags and captions only, no image upload to the model), the type's stages and price table | stages for this order, a quote with a short breakdown, a suggested deadline |

- **Per order runs on accept, not on submit,** so declined requests cost no
  calls. It runs through the process queue so a Bedrock outage never blocks
  accepting; on failure the order simply has no draft and the artist quotes by
  hand.
- **History needs data.** With fewer than 5 completed orders the history
  suggestion is hidden rather than shown empty.
- **The quote draft never goes below the field-priced estimate** from the
  [form builder](../form-builder/README.md#pricing) without saying why in its
  breakdown.

## Data model

```text
AiSuggestion   id, artistId, kind (TYPE_STAGES|HISTORY|ORDER_DRAFT), commissionTypeId?,
               commissionId?, payload Json, modelId, status (DRAFT|ACCEPTED|DISCARDED),
               createdAt, reviewedAt?
```

`payload` is validated against the same schema used as the Bedrock tool input,
so an accepted suggestion can be applied without re-parsing free text.

## Limits

- Per-artist daily cap on suggestion calls, from `SystemParameters`
  (`art.ai.dailylimit`), on top of the module's per-minute limit.
- Client contact details, emails and names are never sent to the model.

## Screens

- "Suggest stages" button and suggestion review in the stage editor.
- History insights panel in the stage editor.
- Quote review on the order detail: AI draft shown as editable fields with its
  breakdown, a Discard button, and Send.
