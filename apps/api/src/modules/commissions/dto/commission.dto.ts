import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  CommissionStatus,
  PasscodeSource,
  PaymentStatus,
  PreferredContactMethod,
} from '@prisma/client';
import type { Prisma } from '@prisma/client';
import {
  COMMISSION_STEP_KEYS,
  type CommissionStepKey,
  REFERENCE_URL_LIMIT,
  REFERENCE_URL_OPTIONS,
} from '@/modules/commissions/commissions.constants';
import { IsTiptapDocument } from '@/common/validators/tiptap-document.validator';
import {
  OrderAnswerDto,
  OrderFormAnswerDto,
} from '@/modules/order-forms/dto/order-form.dto';
import { ORDER_FORM_LIMITS } from '@/modules/order-forms/order-forms.constants';

export {
  CommissionStatus,
  PasscodeSource,
  PaymentStatus,
  PreferredContactMethod,
};

export class CommissionStepsDto {
  @ApiProperty({ nullable: true })
  ideaConfirmedAt: string | null;

  @ApiProperty({ nullable: true })
  sketchConfirmedAt: string | null;

  @ApiProperty({ nullable: true })
  paymentConfirmedAt: string | null;

  @ApiProperty({ nullable: true })
  lineDoneAt: string | null;

  @ApiProperty({ nullable: true })
  coloringDoneAt: string | null;

  @ApiProperty({ nullable: true })
  finishedAt: string | null;
}

export enum CommissionQuoteDraft {
  DRAFTING = 'DRAFTING',
  READY = 'READY',
  FAILED = 'FAILED',
}

export class CommissionTermsDto {
  @ApiProperty({ description: 'The terms version the client agreed to' })
  versionId!: string;

  @ApiProperty({ example: 3 })
  number!: number;

  @ApiProperty({ nullable: true, type: String })
  acceptedAt!: string | null;
}

export class CommissionDto {
  @ApiProperty({ example: 'clx1234567890' })
  id: string;

  @ApiProperty({
    example: 'PLVANE',
    description: 'Six letters shown on the queue. It never opens the order.',
  })
  publicCode: string;

  @ApiProperty()
  artistId: string;

  @ApiProperty()
  clientId: string;

  @ApiProperty({ nullable: true })
  commissionOpeningId: string | null;

  @ApiProperty({ nullable: true })
  groupId: string | null;

  @ApiProperty({ nullable: true })
  paymentMethodId: string | null;

  @ApiProperty({
    enum: CommissionStatus,
    example: CommissionStatus.PENDING,
  })
  status: CommissionStatus;

  @ApiProperty({ nullable: true, description: 'Custom triage ordering' })
  priority: number | null;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Tiptap/ProseMirror JSON document',
  })
  idea: Prisma.JsonValue;

  @ApiProperty({ example: '2026-09-01T00:00:00.000Z', nullable: true })
  deadline: string | null;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.NOT_YET })
  paymentStatus: PaymentStatus;

  @ApiProperty({
    description: 'Whether this commission is hidden from the public /queue',
  })
  isHiddenInQueue: boolean;

  @ApiProperty({
    description: 'Whether the finished artwork may be posted in the gallery',
  })
  allowGalleryPost: boolean;

  @ApiProperty({
    nullable: true,
    description: 'Set once the retention purge has run',
  })
  purgedAt: string | null;

  @ApiProperty({ nullable: true })
  commissionTypeId: string | null;

  @ApiProperty({
    nullable: true,
    description: 'Also the i18n key: commission.type.<key>',
  })
  commissionTypeKey: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description:
      "The artist's own name for the type, for keys without a translation",
  })
  commissionTypeLabel: string | null;

  @ApiProperty({
    nullable: true,
    description: 'Key of the selected CommissionOption',
  })
  optionKey: string | null;

  @ApiProperty({
    type: [String],
    description: 'Keys of selected CommissionAddon rows',
  })
  addonKeys: string[];

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Version of the order form the client filled',
  })
  formVersion: number | null;

  @ApiProperty({
    type: [OrderAnswerDto],
    description: 'Answers with the labels and prices the client saw',
  })
  answers: OrderAnswerDto[];

  @ApiProperty({ example: 'USD' })
  currency: string;

  @ApiProperty({
    nullable: true,
    description: "Quote, in currency's smallest unit",
  })
  quote: number | null;

  @ApiProperty({
    nullable: true,
    description: 'Quote snapshotted at accept time, to detect later changes',
  })
  originalQuote: number | null;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Lower bound of the price calculated at submission',
  })
  estimateLow: number | null;

  @ApiProperty({
    nullable: true,
    type: Number,
    description:
      'Upper bound of the calculated price; null when open-ended or no estimate',
  })
  estimateHigh: number | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'When a quote was last sent to the client',
  })
  quoteSentAt: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'When the optional decline email went out',
  })
  declineEmailSentAt: string | null;

  @ApiProperty({ nullable: true, type: String })
  quoteAgreedAt: string | null;

  @ApiProperty({
    enum: CommissionQuoteDraft,
    enumName: 'CommissionQuoteDraft',
    nullable: true,
    description: 'Where the AI quote draft stands; null when there is none',
  })
  quoteDraft: CommissionQuoteDraft | null;

  @ApiProperty({
    description: 'When the status last changed, or when it was sent',
  })
  statusChangedAt: string;

  @ApiProperty({ example: 'Jane Doe' })
  clientName: string;

  @ApiProperty({ example: 'jane@example.com' })
  clientEmail: string;

  @ApiProperty({ enum: PreferredContactMethod })
  preferredContactMethod: PreferredContactMethod;

  @ApiProperty({ nullable: true })
  contactHandle: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description:
      "Contact this commission was placed with: a SocialPlatform name, or 'email'",
  })
  contactPlatform: string | null;

  @ApiProperty({ nullable: true, type: String })
  contactValue: string | null;

  @ApiProperty({ type: [String] })
  referenceAssets: string[];

  @ApiProperty({ nullable: true })
  deliveredAt: string | null;

  @ApiProperty({
    type: CommissionTermsDto,
    nullable: true,
    description: 'The terms the client agreed to; null when there were none',
  })
  terms: CommissionTermsDto | null;

  @ApiProperty({ type: CommissionStepsDto })
  steps: CommissionStepsDto;

  @ApiProperty({
    enum: PasscodeSource,
    enumName: 'PasscodeSource',
    nullable: true,
    description: 'Who set the queue passcode; null when none is set',
  })
  passcodeSource: PasscodeSource | null;

  @ApiProperty({ example: '2026-07-23T00:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-07-23T00:00:00.000Z' })
  updatedAt: string;
}

export class SubmittedCommissionDto extends CommissionDto {
  @ApiProperty({
    description:
      'Private code that opens this order at /queue/[code]; only returned to the submitter',
  })
  accessCode!: string;
}

export class CommissionPublicDto {
  @ApiProperty({ example: 'clx1234567890' })
  id: string;

  @ApiProperty({ example: 'PLVANE' })
  publicCode: string;

  @ApiProperty({
    description: 'Private code used to view/manage this commission',
  })
  accessCode: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Tiptap/ProseMirror JSON document',
  })
  idea: Prisma.JsonValue;

  @ApiProperty({ example: '2026-09-01T00:00:00.000Z', nullable: true })
  deadline: string | null;

  @ApiProperty({
    enum: CommissionStatus,
    example: CommissionStatus.PENDING,
  })
  status: CommissionStatus;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.NOT_YET })
  paymentStatus: PaymentStatus;

  @ApiProperty({ nullable: true })
  commissionTypeId: string | null;

  @ApiProperty({
    nullable: true,
    description: 'Also the i18n key: commission.type.<key>',
  })
  commissionTypeKey: string | null;

  @ApiProperty({ nullable: true, type: String })
  commissionTypeLabel: string | null;

  @ApiProperty({ example: 'USD' })
  currency: string;

  @ApiProperty({ nullable: true })
  quote: number | null;

  @ApiProperty({ type: [String] })
  referenceAssets: string[];

  @ApiProperty({
    enum: PasscodeSource,
    enumName: 'PasscodeSource',
    nullable: true,
  })
  passcodeSource: PasscodeSource | null;

  @ApiProperty({
    description: 'Whether the client may set a passcode yet (once accepted)',
  })
  canSetPasscode: boolean;

  @ApiProperty()
  isHiddenInQueue: boolean;

  @ApiProperty()
  allowGalleryPost: boolean;

  @ApiProperty({ nullable: true, type: String })
  contactPlatform: string | null;

  @ApiProperty({ nullable: true, type: String })
  contactValue: string | null;

  @ApiProperty({ nullable: true })
  deliveredAt: string | null;

  @ApiProperty({
    type: CommissionTermsDto,
    nullable: true,
    description: 'The terms the client agreed to; null when there were none',
  })
  terms: CommissionTermsDto | null;

  @ApiProperty({ example: '2026-07-23T00:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-07-23T00:00:00.000Z' })
  updatedAt: string;
}

class CommissionRequestBaseDto {
  @ApiProperty({ description: 'Id of the artist being commissioned' })
  @IsString()
  @IsNotEmpty()
  artistId: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Tiptap/ProseMirror JSON document describing the idea',
  })
  @IsTiptapDocument()
  idea: Prisma.InputJsonValue;

  @ApiProperty({ example: '2026-09-01', required: false })
  @IsOptional()
  @IsDateString()
  deadline?: string;

  @ApiProperty({
    required: false,
    description: 'Id of a CommissionType',
  })
  @IsOptional()
  @IsString()
  commissionTypeId?: string;

  @ApiProperty({
    required: false,
    description: 'Key of a CommissionOption',
  })
  @IsOptional()
  @IsString()
  optionKey?: string;

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  addonKeys?: string[];

  @ApiProperty({
    required: false,
    description:
      'Published order form the client filled; answers are checked and priced against it',
  })
  @IsOptional()
  @IsString()
  formId?: string;

  @ApiProperty({ type: [OrderFormAnswerDto], required: false })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(ORDER_FORM_LIMITS.fields)
  @ValidateNested({ each: true })
  @Type(() => OrderFormAnswerDto)
  answers?: OrderFormAnswerDto[];

  @ApiProperty({
    enum: PreferredContactMethod,
    default: PreferredContactMethod.EMAIL,
    required: false,
  })
  @IsOptional()
  @IsEnum(PreferredContactMethod)
  preferredContactMethod?: PreferredContactMethod;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  contactHandle?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Object keys returned by POST /images/sign',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  referenceAssets?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    description:
      'External reference links (e.g. a Pinterest board or Drive folder), stored as-is',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(REFERENCE_URL_LIMIT)
  @IsUrl(REFERENCE_URL_OPTIONS, { each: true })
  referenceUrls?: string[];

  @ApiProperty({
    default: false,
    required: false,
    description:
      'Whether this commission (status, type) should show in the public /queue',
  })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @ApiProperty({
    required: false,
    description:
      "Whether the finished artwork may be posted in the artist's gallery; defaults to the artist's setting",
  })
  @IsOptional()
  @IsBoolean()
  allowGalleryPost?: boolean;
}

export class SubmitCommissionDto extends CommissionRequestBaseDto {
  @ApiProperty({
    example: 'Jane Doe',
    required: false,
    description:
      'Required when not signed in, unless matchedProfileId already has one on file; taken from the account otherwise',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  clientName?: string;

  @ApiProperty({
    example: 'jane@example.com',
    required: false,
    description:
      'Required when not signed in, unless matchedProfileId already has one on file; taken from the account otherwise',
  })
  @IsOptional()
  @IsEmail()
  clientEmail?: string;

  @ApiProperty({
    required: false,
    example: 'jane',
    description:
      'Handle for a new identity when not signed in; suffixed if already taken',
  })
  @IsOptional()
  @IsString()
  clientHandle?: string;

  @ApiProperty({
    required: false,
    description:
      'Profile the anonymous client confirmed as theirs from matchCommissionIdentity',
  })
  @IsOptional()
  @IsString()
  matchedProfileId?: string;

  @ApiProperty({
    required: false,
    example: 'Discord',
    description:
      "Chosen contact point: a SocialPlatform name, or 'email'. Takes precedence over preferredContactMethod",
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  contactPlatform?: string;

  @ApiProperty({
    required: false,
    description: "Handle or address on contactPlatform; ignored for 'email'",
  })
  @IsOptional()
  @IsString()
  contactValue?: string;

  @ApiProperty({
    required: false,
    description:
      "The artist's current terms version the client agreed to; required when the artist has terms",
  })
  @IsOptional()
  @IsString()
  termsVersionId?: string;
}

export class CreatePrivateCommissionDto extends CommissionRequestBaseDto {
  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  @IsNotEmpty()
  clientName: string;

  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  clientEmail: string;

  @ApiProperty({
    required: false,
    example: 'Discord',
    description:
      "Where to reach the client, copied from another order: a SocialPlatform name, or 'email'",
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  contactPlatform?: string;

  @ApiProperty({
    required: false,
    description: "Handle or address on contactPlatform; ignored for 'email'",
  })
  @IsOptional()
  @IsString()
  contactValue?: string;
}

export class UpdateCommissionStatusDto {
  @ApiProperty({ enum: CommissionStatus })
  @IsEnum(CommissionStatus)
  status: CommissionStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdatePaymentStatusDto {
  @ApiProperty({ enum: PaymentStatus })
  @IsEnum(PaymentStatus)
  paymentStatus: PaymentStatus;
}

export class UpdateCommissionPriorityDto {
  @ApiProperty({
    description:
      'Custom triage ordering — lower sorts first. Null clears it back to first-come-first-serve.',
    nullable: true,
  })
  @IsOptional()
  @IsInt()
  priority: number | null;
}

export class SendQuoteDto {
  @ApiProperty({
    example: 6900,
    description: "Quoted price, in the currency's smallest unit",
  })
  @IsInt()
  @Min(0)
  amount: number;

  @ApiProperty({
    required: false,
    description: 'Shown to the client as a note and in the email',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  message?: string;

  @ApiProperty({
    required: false,
    default: false,
    description: 'Also accept the request at this price',
  })
  @IsOptional()
  @IsBoolean()
  accept?: boolean;
}

export class UpdateCommissionStepDto {
  @ApiProperty({ enum: COMMISSION_STEP_KEYS })
  @IsEnum(COMMISSION_STEP_KEYS)
  step: CommissionStepKey;

  @ApiProperty({
    description: 'Whether the step is done (sets/clears its timestamp)',
  })
  @IsBoolean()
  done: boolean;
}

export class UpdateCommissionQuoteDto {
  @ApiProperty({ nullable: true, required: false })
  @IsOptional()
  @IsString()
  commissionTypeId?: string | null;

  @ApiProperty({ nullable: true, required: false })
  @IsOptional()
  @IsString()
  optionKey?: string | null;

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  addonKeys?: string[];

  @ApiProperty({
    nullable: true,
    required: false,
    description: "Quote, in currency's smallest unit",
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  quote?: number | null;
}

export class UpdateCommissionVisibilityDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  isHiddenInQueue?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  allowGalleryPost?: boolean;
}

export class DeliverCommissionDto {
  @ApiProperty({
    type: [String],
    description:
      'Object keys of the final artwork, returned by POST /images/sign',
  })
  @IsArray()
  @IsString({ each: true })
  images: string[];
}

export class AddReferenceAssetsDto {
  @ApiProperty({
    type: [String],
    required: false,
    description: 'Object keys returned by POST /images/sign',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keys?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    description:
      'Raw external links (e.g. a Google Drive reference sheet) — stored as-is, not validated as images',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  urls?: string[];
}
