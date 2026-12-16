import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  OrderFormFieldKind,
  OrderFormStatus,
  OrderFormSystemKey,
  PriceMode,
} from '@prisma/client';
import { ORDER_FORM_LIMITS } from '@/modules/order-forms/order-forms.constants';

export const CHOICE_DISPLAYS = ['CARDS', 'PICTURES', 'DROPDOWN'] as const;
export type ChoiceDisplay = (typeof CHOICE_DISPLAYS)[number];

export class OrderFormFieldConfigDto {
  @ApiProperty({ required: false, description: 'Longest answer allowed' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(ORDER_FORM_LIMITS.maxLength)
  maxLength?: number;

  @ApiProperty({ required: false, description: 'Most images allowed' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(ORDER_FORM_LIMITS.maxFiles)
  maxFiles?: number;

  @ApiProperty({ required: false, description: 'Smallest number allowed' })
  @IsOptional()
  @IsInt()
  @Min(0)
  min?: number;

  @ApiProperty({ required: false, description: 'Largest number allowed' })
  @IsOptional()
  @IsInt()
  @Min(0)
  max?: number;

  @ApiProperty({
    required: false,
    description: 'Price added for each unit of a number answer',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(ORDER_FORM_LIMITS.amount)
  unitAmount?: number;

  @ApiProperty({
    required: false,
    description: 'A date sooner than this many days from now adds rushAmount',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(ORDER_FORM_LIMITS.rushDays)
  rushDays?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(ORDER_FORM_LIMITS.amount)
  rushAmount?: number;

  @ApiProperty({
    required: false,
    description: 'Added when the client keeps the piece out of the gallery',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(ORDER_FORM_LIMITS.amount)
  privateFee?: number;

  @ApiProperty({ required: false, enum: CHOICE_DISPLAYS })
  @IsOptional()
  @IsIn(CHOICE_DISPLAYS)
  display?: ChoiceDisplay;
}

export class OrderFormChoiceDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  label: string;

  @ApiProperty({ nullable: true, type: String })
  imageUrl: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Gallery tag that narrows the examples once picked',
  })
  exampleTag: string | null;

  @ApiProperty({ enum: PriceMode })
  priceMode: PriceMode;

  @ApiProperty({
    description:
      "In the currency's smallest unit, or a whole percent when priceMode is PERCENTAGE",
  })
  amount: number;

  @ApiProperty({ nullable: true, type: Number })
  maxAmount: number | null;
}

export class OrderFormFieldDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: OrderFormFieldKind })
  kind: OrderFormFieldKind;

  @ApiProperty({ enum: OrderFormSystemKey, nullable: true })
  systemKey: OrderFormSystemKey | null;

  @ApiProperty()
  label: string;

  @ApiProperty({ nullable: true, type: String })
  help: string | null;

  @ApiProperty()
  required: boolean;

  @ApiProperty({ type: OrderFormFieldConfigDto })
  config: OrderFormFieldConfigDto;

  @ApiProperty({ type: [OrderFormChoiceDto] })
  choices: OrderFormChoiceDto[];
}

export class OrderFormDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  artistId: string;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Null for the default form',
  })
  commissionTypeId: string | null;

  @ApiProperty({ enum: OrderFormStatus })
  status: OrderFormStatus;

  @ApiProperty({ description: '0 until the first publish' })
  version: number;

  @ApiProperty({ nullable: true, type: String })
  publishedAt: string | null;

  @ApiProperty()
  updatedAt: string;

  @ApiProperty({
    description:
      "Price every order starts from, in the currency's smallest unit",
  })
  basePrice: number;

  @ApiProperty({
    nullable: true,
    type: String,
    description: "Gallery tag for examples; null uses the type's own tag",
  })
  exampleTag: string | null;

  @ApiProperty({ description: 'Show no examples for this type' })
  examplesHidden: boolean;

  @ApiProperty({ type: [OrderFormFieldDto] })
  fields: OrderFormFieldDto[];
}

export class OrderFormSummaryDto {
  @ApiProperty({ nullable: true, type: String })
  commissionTypeId: string | null;

  @ApiProperty({ nullable: true, type: Number })
  publishedVersion: number | null;

  @ApiProperty({ description: 'The draft differs from what clients see' })
  hasUnpublishedChanges: boolean;

  @ApiProperty()
  updatedAt: string;
}

export class SaveOrderFormChoiceDto {
  @ApiProperty({ example: 'Half body' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(ORDER_FORM_LIMITS.label)
  label: string;

  @ApiProperty({ required: false, nullable: true, type: String })
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  imageUrl?: string | null;

  @ApiProperty({ required: false, nullable: true, type: String })
  @IsOptional()
  @IsString()
  @MaxLength(ORDER_FORM_LIMITS.label)
  exampleTag?: string | null;

  @ApiProperty({ enum: PriceMode, default: PriceMode.FIXED })
  @IsEnum(PriceMode)
  priceMode: PriceMode;

  @ApiProperty({ example: 1000 })
  @IsInt()
  @Min(0)
  @Max(ORDER_FORM_LIMITS.amount)
  amount: number;

  @ApiProperty({ required: false, nullable: true, type: Number })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(ORDER_FORM_LIMITS.amount)
  maxAmount?: number | null;
}

export class SaveOrderFormFieldDto {
  @ApiProperty({ enum: OrderFormFieldKind })
  @IsEnum(OrderFormFieldKind)
  kind: OrderFormFieldKind;

  @ApiProperty({ enum: OrderFormSystemKey, required: false, nullable: true })
  @IsOptional()
  @IsEnum(OrderFormSystemKey)
  systemKey?: OrderFormSystemKey | null;

  @ApiProperty({ example: 'Background' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(ORDER_FORM_LIMITS.label)
  label: string;

  @ApiProperty({ required: false, nullable: true, type: String })
  @IsOptional()
  @IsString()
  @MaxLength(ORDER_FORM_LIMITS.help)
  help?: string | null;

  @ApiProperty({ default: false })
  @IsBoolean()
  required: boolean;

  @ApiProperty({ type: OrderFormFieldConfigDto, required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => OrderFormFieldConfigDto)
  config?: OrderFormFieldConfigDto;

  @ApiProperty({ type: [SaveOrderFormChoiceDto], required: false })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(ORDER_FORM_LIMITS.choices)
  @ValidateNested({ each: true })
  @Type(() => SaveOrderFormChoiceDto)
  choices?: SaveOrderFormChoiceDto[];
}

export class SaveOrderFormDto {
  @ApiProperty({
    required: false,
    description:
      "Price every order starts from, in the currency's smallest unit",
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(ORDER_FORM_LIMITS.amount)
  basePrice?: number;

  @ApiProperty({
    required: false,
    nullable: true,
    type: String,
    description: "Gallery tag for examples; null uses the type's own tag",
  })
  @IsOptional()
  @IsString()
  @MaxLength(ORDER_FORM_LIMITS.label)
  exampleTag?: string | null;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  examplesHidden?: boolean;

  @ApiProperty({
    type: [SaveOrderFormFieldDto],
    description: 'Every question in the order clients see them',
  })
  @IsArray()
  @ArrayMaxSize(ORDER_FORM_LIMITS.fields)
  @ValidateNested({ each: true })
  @Type(() => SaveOrderFormFieldDto)
  fields: SaveOrderFormFieldDto[];
}

export class OrderFormAnswerDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  fieldId: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Chosen choices, or the ticked checkbox',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(ORDER_FORM_LIMITS.choices)
  @IsString({ each: true })
  choiceIds?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(ORDER_FORM_LIMITS.maxLength)
  text?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(ORDER_FORM_LIMITS.amount)
  number?: number;

  @ApiProperty({ required: false, example: '2027-01-15' })
  @IsOptional()
  @IsDateString()
  date?: string;
}

export class EstimateOrderFormDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  formId: string;

  @ApiProperty({ type: [OrderFormAnswerDto] })
  @IsArray()
  @ArrayMaxSize(ORDER_FORM_LIMITS.fields)
  @ValidateNested({ each: true })
  @Type(() => OrderFormAnswerDto)
  answers: OrderFormAnswerDto[];

  @ApiProperty({
    required: false,
    description: 'False when the client keeps the piece out of the gallery',
  })
  @IsOptional()
  @IsBoolean()
  allowGalleryPost?: boolean;
}

export class OrderFormEstimateDto {
  @ApiProperty({ description: "In the currency's smallest unit" })
  low: number;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Null when a choice is priced "from"',
  })
  high: number | null;

  @ApiProperty({ example: 'USD' })
  currency: string;
}

export class OrderAnswerChoiceDto {
  @ApiProperty()
  label: string;

  @ApiProperty({ enum: PriceMode })
  priceMode: PriceMode;

  @ApiProperty()
  amount: number;

  @ApiProperty({ nullable: true, type: Number })
  maxAmount: number | null;
}

/** One answer as the client saw the question, kept with the order. */
export class OrderAnswerDto {
  @ApiProperty()
  fieldId: string;

  @ApiProperty({ enum: OrderFormFieldKind })
  kind: OrderFormFieldKind;

  @ApiProperty()
  label: string;

  @ApiProperty({ type: [OrderAnswerChoiceDto] })
  choices: OrderAnswerChoiceDto[];

  @ApiProperty({ nullable: true, type: String })
  text: string | null;

  @ApiProperty({ nullable: true, type: Number })
  number: number | null;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Price per unit of a number answer, as it was',
  })
  unitAmount: number | null;

  @ApiProperty({ nullable: true, type: String })
  date: string | null;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Rush fee added because the date was soon',
  })
  rushAmount: number | null;
}
