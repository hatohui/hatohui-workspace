import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AppScope,
  CommissionStatus,
  Visibility,
  type User,
} from '@prisma/client';
import { Database } from '@/infra/db';
import { EmailService } from '@/infra/email';
import { OrderPlanService } from '@/modules/commission-plan/services/order-plan.service';
import { resolveAmounts } from '@/modules/commission-plan/utils/payment-amounts';
import { DELIVERY_STAGE_KEY } from '@/modules/commission-stages/commission-stages.constants';
import { QUOTE_EMAIL_TEMPLATE_CONFIG_TYPE } from '@/modules/commissions/commissions.constants';
import {
  QuoteDraftState,
  QuoteDueSteps,
  type QuoteReviewDto,
  type SendQuotePlanDto,
} from '@/modules/commission-quote/dto/quote-review.dto';
import { quotePlanProblem } from '@/modules/commission-quote/utils/quote-plan';
import {
  QuoteBasisService,
  quoteOrderInclude,
  type QuoteOrder,
} from '@/modules/commission-quote/services/quote-basis.service';
import { OrderDraftService } from '@/modules/commission-quote/services/order-draft.service';

/** Taken orders whose quote is still being worked out */
const QUOTABLE_STATUSES: CommissionStatus[] = [
  CommissionStatus.ACCEPTED,
  CommissionStatus.NOT_YET_STARTED,
  CommissionStatus.QUEUED,
];

/**
 * The quote an artist reviews after accepting: the AI draft or their own
 * prices, sent as the client's one acceptance email, then agreed.
 */
@Injectable()
export class QuoteReviewService {
  constructor(
    private readonly db: Database,
    private readonly email: EmailService,
    private readonly drafts: OrderDraftService,
    private readonly basis: QuoteBasisService,
    private readonly orderPlan: OrderPlanService,
  ) {}

  async review(artistId: string, id: string): Promise<QuoteReviewDto> {
    const order = await this.owned(artistId, id);
    const [basis, draft, dailyLimit] = await Promise.all([
      this.basis.build(order),
      this.drafts.state(artistId, id),
      this.drafts.dailyLimit(),
    ]);
    const detail = order.detail;
    return {
      state: draft.state,
      draft: draft.draft,
      fromPrices: basis.fromPrices,
      sent: this.basis.sent(order),
      sentAt: detail?.quoteSentAt?.toISOString() ?? null,
      agreedAt: detail?.quoteAgreedAt?.toISOString() ?? null,
      hasPaidSteps: order.payments.some((payment) => payment.paidAt !== null),
      steps: order.payments.map((payment) => ({
        id: payment.id,
        label: payment.label,
        stageKey: payment.stageKey,
        amount: payment.amount,
        paidAt: payment.paidAt?.toISOString() ?? null,
      })),
      timing: basis.timing,
      recipient: order.client.email,
      dailyLimit,
    };
  }

  /** Called when a request is accepted. Never blocks accepting. */
  async onAccepted(artistId: string, id: string): Promise<void> {
    const order = await this.db.commission.findUnique({
      where: { id },
      select: { detail: { select: { quoteSentAt: true } } },
    });
    if (order?.detail?.quoteSentAt) return;
    const { state } = await this.drafts.state(artistId, id);
    if (state !== QuoteDraftState.NONE) return;
    await this.drafts.request(artistId, id).catch(() => false);
  }

  async draftAgain(artistId: string, id: string): Promise<QuoteReviewDto> {
    const order = await this.owned(artistId, id);
    this.assertQuotable(order);
    await this.drafts.request(artistId, id);
    return this.review(artistId, id);
  }

  async discard(artistId: string, id: string): Promise<QuoteReviewDto> {
    await this.owned(artistId, id);
    await this.drafts.discard(id);
    return this.review(artistId, id);
  }

  async send(
    artistId: string,
    id: string,
    dto: SendQuotePlanDto,
  ): Promise<QuoteReviewDto> {
    const order = await this.owned(artistId, id);
    this.assertQuotable(order);
    const detail = order.detail;
    if (!detail) throw new NotFoundException('Order not found');
    if (detail.quoteAgreedAt) {
      throw new BadRequestException('This quote was already agreed');
    }
    const updating = detail.quoteSentAt !== null;
    const note = dto.note?.trim() || null;
    if (updating && !note) {
      throw new BadRequestException(
        'Add a note so the client knows what changed',
      );
    }
    const problem = quotePlanProblem(dto);
    if (problem) throw new BadRequestException(problem);

    const keepPayments = order.payments.some((payment) => payment.paidAt);
    const paid = order.payments
      .filter((payment) => payment.paidAt)
      .reduce((sum, payment) => sum + payment.amount, 0);
    if (keepPayments && dto.quote < paid) {
      throw new BadRequestException(
        'The new price is less than what was already paid',
      );
    }
    const message = dto.message?.trim() || null;
    const amounts = resolveAmounts(
      dto.payments.map((payment) => ({
        mode: payment.mode,
        value: payment.value,
      })),
      dto.quote,
    );

    await this.db.$transaction(async (tx) => {
      if (!keepPayments) {
        await tx.commissionPayment.deleteMany({ where: { commissionId: id } });
      }
      await tx.commissionStage.deleteMany({ where: { commissionId: id } });
      const stages = await tx.commissionStage.createManyAndReturn({
        data: dto.stages.map((stage, position) => ({
          commissionId: id,
          key: stage.key,
          label: stage.label.trim(),
          days: stage.days ?? null,
          position,
        })),
      });
      const idByKey = new Map(stages.map((stage) => [stage.key, stage.id]));
      if (!keepPayments) {
        await tx.commissionPayment.createMany({
          data: dto.payments.map((payment, position) => ({
            commissionId: id,
            stageId:
              payment.stageKey === DELIVERY_STAGE_KEY
                ? null
                : (idByKey.get(payment.stageKey) ?? null),
            stageKey: payment.stageKey,
            label: payment.label?.trim() || null,
            mode: payment.mode,
            value: payment.value,
            amount: amounts[position],
            position,
          })),
        });
      } else {
        // Paid steps stay as they are; they follow the stages by key.
        for (const payment of order.payments) {
          await tx.commissionPayment.update({
            where: { id: payment.id },
            data: { stageId: idByKey.get(payment.stageKey) ?? null },
          });
        }
      }
      await tx.commissionDetail.update({
        where: { commissionId: id },
        data: {
          quote: dto.quote,
          originalQuote: detail.originalQuote ?? dto.quote,
          deadline: dto.deadline ? new Date(dto.deadline) : null,
          quoteSentAt: new Date(),
        },
      });
      const body = [note, message].filter(Boolean).join('\n\n');
      if (body) {
        await tx.comment.create({
          data: {
            commissionId: id,
            authorRole: 'ARTIST',
            visibility: Visibility.CLIENT,
            body,
          },
        });
      }
    });
    if (keepPayments) {
      await this.orderPlan.followQuote(
        id,
        dto.quote,
        dto.dueSteps === QuoteDueSteps.KEEP ? 'keep' : 'spread',
      );
    }

    await this.emailQuote(await this.owned(artistId, id), {
      message,
      note,
      updating,
    });
    return this.review(artistId, id);
  }

  /** For a deal made over DM: the order starts on its first stage. */
  async markAgreed(
    artistId: string,
    id: string,
    viewer: User,
  ): Promise<QuoteReviewDto> {
    const order = await this.owned(artistId, id);
    this.assertQuotable(order);
    if (!order.detail?.quoteSentAt) {
      throw new BadRequestException('Send the quote first');
    }
    await this.db.commissionDetail.update({
      where: { commissionId: id },
      data: { quoteAgreedAt: order.detail.quoteAgreedAt ?? new Date() },
    });
    await this.orderPlan.start(artistId, id, viewer.id);
    return this.review(artistId, id);
  }

  /** The client agrees on their order page: the order starts its first stage. */
  async agreeByCode(code: string): Promise<void> {
    const order = await this.db.commission.findUnique({
      where: { accessCode: code },
      include: quoteOrderInclude,
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.detail?.quoteAgreedAt) return;
    this.assertQuotable(order);
    if (!order.detail?.quoteSentAt) {
      throw new BadRequestException('There is no quote to agree to yet');
    }
    await this.db.commissionDetail.update({
      where: { commissionId: order.id },
      data: { quoteAgreedAt: new Date() },
    });
    await this.orderPlan.start(
      order.artistId,
      order.id,
      order.client.userId ?? order.artistId,
    );
  }

  private assertQuotable(order: QuoteOrder) {
    if (order.purgedAt || !QUOTABLE_STATUSES.includes(order.status)) {
      throw new BadRequestException('Accept the request before quoting it');
    }
  }

  private async emailQuote(
    order: QuoteOrder,
    extra: { message: string | null; note: string | null; updating: boolean },
  ): Promise<void> {
    const config = await this.db.systemParameters.findUnique({
      where: {
        type_scope: {
          type: QUOTE_EMAIL_TEMPLATE_CONFIG_TYPE,
          scope: AppScope.ART,
        },
      },
    });
    const templateId = config ? Number(config.value) : NaN;
    if (!Number.isInteger(templateId) || templateId <= 0) return;

    const detail = order.detail;
    if (!detail) return;
    const labelOf = (key: string) =>
      order.stages.find((stage) => stage.key === key)?.label ?? null;
    await this.email.sendTemplateEmail({
      to: [{ email: order.client.email, name: order.client.name }],
      templateId,
      params: {
        label: `${detail.commissionType?.key ?? 'Commission'} — ${order.client.name}`,
        quote: detail.quote,
        currency: detail.currency,
        note: extra.message,
        changeNote: extra.note,
        updated: extra.updating,
        accepted: true,
        accessCode: order.accessCode,
        deadline: detail.deadline?.toISOString().slice(0, 10) ?? null,
        stages: order.stages.map((stage) => stage.label),
        payments: order.payments.map((payment) => ({
          label: payment.label,
          amount: payment.amount,
          beforeStage: labelOf(payment.stageKey),
        })),
      },
    });
  }

  private async owned(artistId: string, id: string): Promise<QuoteOrder> {
    const order = await this.db.commission.findUnique({
      where: { id },
      include: quoteOrderInclude,
    });
    if (!order || order.artistId !== artistId) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }
}
