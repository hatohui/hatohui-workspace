import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PaymentAmountMode } from '@prisma/client';
import { QUOTE_LIMITS } from '@/modules/commission-quote/commission-quote.constants';
import { STAGE_KEY_PATTERN } from '@/modules/commission-stages/commission-stages.constants';

export enum QuoteDraftState {
  /** Nothing drafted and nothing waiting */
  NONE = 'NONE',
  DRAFTING = 'DRAFTING',
  READY = 'READY',
  FAILED = 'FAILED',
  /** The day's drafts are used up */
  LIMIT = 'LIMIT',
  DISCARDED = 'DISCARDED',
}

/** What the steps still due do when the price changes after a payment */
export enum QuoteDueSteps {
  /** Share what is left of the new price */
  SPREAD = 'SPREAD',
  /** Stay as they are */
  KEEP = 'KEEP',
}

export class QuoteLineDto {
  @ApiProperty()
  label: string;

  @ApiProperty({
    description: "Signed amount in the currency's smallest unit",
  })
  amount: number;
}

export class QuoteStageDto {
  @ApiProperty({ description: 'Key payment steps point at' })
  @IsString()
  @Matches(STAGE_KEY_PATTERN)
  @MaxLength(40)
  key: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(QUOTE_LIMITS.label)
  label: string;

  @ApiProperty({ nullable: true, type: Number })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(365)
  days: number | null;
}

export class QuotePaymentDto {
  @ApiProperty({ nullable: true, type: String })
  @IsOptional()
  @IsString()
  @MaxLength(QUOTE_LIMITS.label)
  label: string | null;

  @ApiProperty({
    description: 'A stage key from this quote, or "delivery"',
  })
  @IsString()
  @Matches(STAGE_KEY_PATTERN)
  stageKey: string;

  @ApiProperty({ enum: PaymentAmountMode, enumName: 'PaymentAmountMode' })
  @IsEnum(PaymentAmountMode)
  mode: PaymentAmountMode;

  @ApiProperty({
    description: "Percent (1 to 100), or a sum in the currency's smallest unit",
  })
  @IsInt()
  @Min(1)
  value: number;
}

export class QuotePlanDto {
  @ApiProperty({ description: "In the currency's smallest unit" })
  quote: number;

  @ApiProperty({ type: QuoteLineDto, isArray: true })
  breakdown: QuoteLineDto[];

  @ApiProperty({ type: QuoteStageDto, isArray: true })
  stages: QuoteStageDto[];

  @ApiProperty({ type: QuotePaymentDto, isArray: true })
  payments: QuotePaymentDto[];

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Finish date, YYYY-MM-DD',
  })
  deadline: string | null;

  @ApiProperty({ nullable: true, type: String })
  message: string | null;
}

export class QuoteOrderStepDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ nullable: true, type: String })
  label: string | null;

  @ApiProperty({ description: 'A stage key of this order, or "delivery"' })
  stageKey: string;

  @ApiProperty({ description: "In the currency's smallest unit" })
  amount: number;

  @ApiProperty({ nullable: true, type: String })
  paidAt: string | null;
}

export class QuoteTimingDto {
  @ApiProperty({ description: 'Working days of orders before this one' })
  queueDays: number;

  @ApiProperty({ description: "Working days of this order's stages" })
  workDays: number;

  @ApiProperty({ description: 'Suggested finish date, YYYY-MM-DD' })
  suggested: string;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'The date the client asked for, if any',
  })
  asked: string | null;
}

export class QuoteReviewDto {
  @ApiProperty({ enum: QuoteDraftState, enumName: 'QuoteDraftState' })
  state: QuoteDraftState;

  @ApiProperty({
    type: QuotePlanDto,
    nullable: true,
    description: 'The AI draft, while it is READY',
  })
  draft: QuotePlanDto | null;

  @ApiProperty({
    type: QuotePlanDto,
    description: "Built from the artist's prices, stages and payment steps",
  })
  fromPrices: QuotePlanDto;

  @ApiProperty({
    type: QuotePlanDto,
    nullable: true,
    description: 'What the client was last sent',
  })
  sent: QuotePlanDto | null;

  @ApiProperty({ nullable: true, type: String })
  sentAt: string | null;

  @ApiProperty({ nullable: true, type: String })
  agreedAt: string | null;

  @ApiProperty({ description: 'Some payment step is already marked paid' })
  hasPaidSteps: boolean;

  @ApiProperty({
    type: QuoteOrderStepDto,
    isArray: true,
    description: "The order's own payment steps as they stand",
  })
  steps: QuoteOrderStepDto[];

  @ApiProperty()
  timing: QuoteTimingDto;

  @ApiProperty({ description: 'Where the quote email goes' })
  recipient: string;

  @ApiProperty()
  dailyLimit: number;
}

export class SendQuotePlanDto {
  @ApiProperty({ description: "In the currency's smallest unit" })
  @IsInt()
  @Min(0)
  quote: number;

  @ApiProperty({ type: QuoteStageDto, isArray: true })
  @IsArray()
  @ArrayMaxSize(QUOTE_LIMITS.stages)
  @ValidateNested({ each: true })
  @Type(() => QuoteStageDto)
  stages: QuoteStageDto[];

  @ApiProperty({ type: QuotePaymentDto, isArray: true })
  @IsArray()
  @ArrayMaxSize(QUOTE_LIMITS.payments)
  @ValidateNested({ each: true })
  @Type(() => QuotePaymentDto)
  payments: QuotePaymentDto[];

  @ApiProperty({ nullable: true, type: String, description: 'YYYY-MM-DD' })
  @IsOptional()
  @IsISO8601({ strict: true })
  deadline: string | null;

  @ApiProperty({ required: false, nullable: true, type: String })
  @IsOptional()
  @IsString()
  @MaxLength(QUOTE_LIMITS.message)
  message?: string | null;

  @ApiProperty({
    required: false,
    nullable: true,
    type: String,
    description: 'What changed; needed when the quote was already sent',
  })
  @IsOptional()
  @IsString()
  @MaxLength(QUOTE_LIMITS.note)
  note?: string | null;

  @ApiProperty({
    required: false,
    enum: QuoteDueSteps,
    enumName: 'QuoteDueSteps',
    description:
      'When a step is already paid: what the steps still due do. Defaults to SPREAD',
  })
  @IsOptional()
  @IsEnum(QuoteDueSteps)
  dueSteps?: QuoteDueSteps;
}
