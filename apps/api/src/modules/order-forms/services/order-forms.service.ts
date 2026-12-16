import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderFormStatus, Prisma } from '@prisma/client';
import { Database } from '@/infra/db';
import { CommissionPricingService } from '@/modules/commission-pricing/services/commission-pricing.service';
import {
  EstimateOrderFormDto,
  OrderAnswerDto,
  OrderFormAnswerDto,
  OrderFormDto,
  OrderFormEstimateDto,
  OrderFormSummaryDto,
  SaveOrderFormFieldDto,
} from '@/modules/order-forms/dto/order-form.dto';
import {
  estimateOrderForm,
  type FormEstimate,
} from '@/modules/order-forms/utils/estimate-order-form';
import { snapshotAnswers } from '@/modules/order-forms/utils/order-form-answers';
import { buildDefaultOrderForm } from '@/modules/order-forms/utils/default-order-form';
import { validateOrderForm } from '@/modules/order-forms/utils/validate-order-form';
import {
  formContent,
  toOrderFormDto,
} from '@/modules/order-forms/utils/order-form-mapping';

const FORM_INCLUDE = {
  fields: {
    orderBy: { position: 'asc' },
    include: { choices: { orderBy: { position: 'asc' } } },
  },
} satisfies Prisma.OrderFormInclude;

export type OrderFormRecord = Prisma.OrderFormGetPayload<{
  include: typeof FORM_INCLUDE;
}>;

type Tx = Prisma.TransactionClient;

export interface PreparedOrder {
  formId: string;
  formVersion: number;
  answers: OrderAnswerDto[];
  estimate: FormEstimate | null;
  /** The first date question's answer, used as the order's deadline. */
  deadline: string | null;
}

function fieldCreates(
  fields: SaveOrderFormFieldDto[],
): Prisma.OrderFormFieldCreateWithoutFormInput[] {
  return fields.map((field, position) => ({
    kind: field.kind,
    systemKey: field.systemKey ?? null,
    label: field.label.trim(),
    help: field.help?.trim() || null,
    required: field.required,
    position,
    config: (field.config ?? {}) as Prisma.InputJsonObject,
    choices: {
      create: (field.choices ?? []).map((choice, choicePosition) => ({
        label: choice.label.trim(),
        imageUrl: choice.imageUrl ?? null,
        exampleTag: choice.exampleTag?.trim() || null,
        priceMode: choice.priceMode,
        amount: choice.amount,
        maxAmount: choice.maxAmount ?? null,
        position: choicePosition,
      })),
    },
  }));
}

@Injectable()
export class OrderFormsService {
  constructor(
    private readonly db: Database,
    private readonly pricing: CommissionPricingService,
  ) {}

  /** What clients fill for a type: its own form, else the default form. */
  async getPublished(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<OrderFormDto> {
    await this.ensureMigrated(artistId);
    const own = commissionTypeId
      ? await this.latestPublished(this.db, artistId, commissionTypeId)
      : null;
    const form = own ?? (await this.latestPublished(this.db, artistId, null));
    if (!form) throw new NotFoundException('This artist has no order form');
    return toOrderFormDto(form);
  }

  /**
   * Before an artist's first form exists, publishes today's fixed form as
   * version 1: one form per type they price, plus the default form. Their
   * options, add-ons, rush fee and private fee move into those forms.
   */
  async ensureMigrated(artistId: string): Promise<void> {
    const existing = await this.db.orderForm.count({ where: { artistId } });
    if (existing > 0) return;
    const artist = await this.db.user.findUnique({
      where: { id: artistId },
      select: { id: true },
    });
    if (!artist) throw new NotFoundException('Artist not found');

    const pricing = await this.pricing.getActive(artistId);
    const scopes = [
      null,
      ...new Set(pricing.options.map((option) => option.commissionTypeId)),
    ];
    await this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${artistId}))`;
      if ((await tx.orderForm.count({ where: { artistId } })) > 0) return;
      for (const commissionTypeId of scopes) {
        await tx.orderForm.create({
          data: {
            artistId,
            commissionTypeId,
            status: OrderFormStatus.PUBLISHED,
            version: 1,
            publishedAt: new Date(),
            fields: {
              create: fieldCreates(
                buildDefaultOrderForm(pricing, commissionTypeId),
              ),
            },
          },
        });
      }
    });
  }

  async estimate(
    artistId: string,
    dto: EstimateOrderFormDto,
  ): Promise<OrderFormEstimateDto> {
    const [prepared, currency] = await Promise.all([
      this.prepareOrder(artistId, null, dto.formId, dto.answers, {
        allowGalleryPost: dto.allowGalleryPost ?? true,
        partial: true,
      }),
      this.pricing.getCurrency(artistId),
    ]);
    return {
      low: prepared.estimate?.low ?? 0,
      high: prepared.estimate ? prepared.estimate.high : 0,
      currency,
    };
  }

  /**
   * Checks answers against a published form of the artist and prices them,
   * keeping each answer with its label and prices as they are now. A partial
   * check (the live estimate) skips unanswered required questions.
   */
  async prepareOrder(
    artistId: string,
    commissionTypeId: string | null,
    formId: string,
    answers: OrderFormAnswerDto[],
    options: { allowGalleryPost: boolean; partial?: boolean },
  ): Promise<PreparedOrder> {
    const record = await this.db.orderForm.findFirst({
      where: { id: formId, artistId, status: OrderFormStatus.PUBLISHED },
      include: FORM_INCLUDE,
    });
    const fitsType =
      options.partial ||
      !record?.commissionTypeId ||
      record.commissionTypeId === commissionTypeId;
    if (!record || !fitsType) {
      throw new BadRequestException(
        'This form changed. Reload the page to see the latest questions.',
      );
    }
    const form = toOrderFormDto(record);
    const checked = snapshotAnswers(form, answers, new Date(), options.partial);
    if ('problem' in checked) throw new BadRequestException(checked.problem);
    return {
      formId: form.id,
      formVersion: form.version,
      answers: checked.answers,
      estimate: estimateOrderForm(
        form,
        checked.answers,
        options.allowGalleryPost,
      ),
      deadline:
        checked.answers.find((answer) => answer.kind === 'DATE')?.date ?? null,
    };
  }

  async listMine(artistId: string): Promise<OrderFormSummaryDto[]> {
    await this.ensureMigrated(artistId);
    const forms = await this.db.orderForm.findMany({
      where: { artistId },
      include: FORM_INCLUDE,
      orderBy: [{ version: 'desc' }],
    });
    const scopes = new Map<string | null, OrderFormSummaryDto>();
    for (const scope of new Set(forms.map((form) => form.commissionTypeId))) {
      const inScope = forms.filter((form) => form.commissionTypeId === scope);
      const draft = inScope.find((form) => form.status === 'DRAFT');
      const published = inScope.find((form) => form.status === 'PUBLISHED');
      const latest = draft ?? published;
      if (!latest) continue;
      scopes.set(scope, {
        commissionTypeId: scope,
        publishedVersion: published?.version ?? null,
        hasUnpublishedChanges:
          !!draft &&
          (!published || formContent(draft) !== formContent(published)),
        updatedAt: latest.updatedAt.toISOString(),
      });
    }
    return [...scopes.values()];
  }

  /** The artist's working copy, started from what clients see now. */
  async getDraft(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<OrderFormDto> {
    await this.assertType(commissionTypeId);
    await this.ensureMigrated(artistId);
    return toOrderFormDto(
      await this.db.$transaction((tx) =>
        this.ensureDraft(tx, artistId, commissionTypeId),
      ),
    );
  }

  async saveDraft(
    artistId: string,
    commissionTypeId: string | null,
    fields: SaveOrderFormFieldDto[],
    basePrice?: number,
    examples: { exampleTag?: string | null; examplesHidden?: boolean } = {},
  ): Promise<OrderFormDto> {
    await this.assertType(commissionTypeId);
    await this.ensureMigrated(artistId);
    const checked = validateOrderForm(fields);
    if ('problem' in checked) throw new BadRequestException(checked.problem);

    const saved = await this.db.$transaction(async (tx) => {
      const draft = await this.ensureDraft(tx, artistId, commissionTypeId);
      await tx.orderFormField.deleteMany({ where: { formId: draft.id } });
      return tx.orderForm.update({
        where: { id: draft.id },
        data: {
          ...(basePrice !== undefined ? { basePrice } : {}),
          ...(examples.exampleTag !== undefined
            ? { exampleTag: examples.exampleTag?.trim() || null }
            : {}),
          ...(examples.examplesHidden !== undefined
            ? { examplesHidden: examples.examplesHidden }
            : {}),
          fields: { create: fieldCreates(checked.fields) },
        },
        include: FORM_INCLUDE,
      });
    });
    return toOrderFormDto(saved);
  }

  /** Shows the draft to clients as the next version. */
  async publish(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<OrderFormDto> {
    await this.assertType(commissionTypeId);
    await this.ensureMigrated(artistId);
    const published = await this.db.$transaction(async (tx) => {
      const draft = await this.ensureDraft(tx, artistId, commissionTypeId);
      const latest = await this.latestPublished(tx, artistId, commissionTypeId);
      if (latest && formContent(latest) === formContent(draft)) return latest;
      return tx.orderForm.create({
        data: {
          artistId,
          commissionTypeId,
          status: OrderFormStatus.PUBLISHED,
          version: (latest?.version ?? 0) + 1,
          publishedAt: new Date(),
          basePrice: draft.basePrice,
          exampleTag: draft.exampleTag,
          examplesHidden: draft.examplesHidden,
          fields: { create: fieldCreates(toSaveFields(draft)) },
        },
        include: FORM_INCLUDE,
      });
    });
    return toOrderFormDto(published);
  }

  /** Drops unpublished edits; the next draft starts from the live form. */
  async discardDraft(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<void> {
    await this.db.orderForm.deleteMany({
      where: { artistId, commissionTypeId, status: OrderFormStatus.DRAFT },
    });
  }

  private latestPublished(
    db: Tx | Database,
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<OrderFormRecord | null> {
    return db.orderForm.findFirst({
      where: {
        artistId,
        commissionTypeId,
        status: OrderFormStatus.PUBLISHED,
      },
      orderBy: { version: 'desc' },
      include: FORM_INCLUDE,
    });
  }

  private async ensureDraft(
    tx: Tx,
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<OrderFormRecord> {
    const draft = await tx.orderForm.findFirst({
      where: { artistId, commissionTypeId, status: OrderFormStatus.DRAFT },
      include: FORM_INCLUDE,
    });
    if (draft) return draft;

    const latest = await this.latestPublished(tx, artistId, commissionTypeId);
    const fields = latest
      ? toSaveFields(latest)
      : buildDefaultOrderForm(
          await this.pricing.getActive(artistId),
          commissionTypeId,
        );
    return tx.orderForm.create({
      data: {
        artistId,
        commissionTypeId,
        status: OrderFormStatus.DRAFT,
        version: latest?.version ?? 0,
        basePrice: latest?.basePrice ?? 0,
        exampleTag: latest?.exampleTag ?? null,
        examplesHidden: latest?.examplesHidden ?? false,
        fields: { create: fieldCreates(fields) },
      },
      include: FORM_INCLUDE,
    });
  }

  private async assertType(commissionTypeId: string | null): Promise<void> {
    if (!commissionTypeId) return;
    const type = await this.db.commissionType.findUnique({
      where: { id: commissionTypeId },
      select: { id: true },
    });
    if (!type) throw new NotFoundException('Commission type not found');
  }
}

function toSaveFields(form: OrderFormRecord): SaveOrderFormFieldDto[] {
  return toOrderFormDto(form).fields.map((field) => ({
    kind: field.kind,
    systemKey: field.systemKey,
    label: field.label,
    help: field.help,
    required: field.required,
    config: field.config,
    choices: field.choices.map((choice) => ({
      label: choice.label,
      imageUrl: choice.imageUrl,
      exampleTag: choice.exampleTag,
      priceMode: choice.priceMode,
      amount: choice.amount,
      maxAmount: choice.maxAmount,
    })),
  }));
}
