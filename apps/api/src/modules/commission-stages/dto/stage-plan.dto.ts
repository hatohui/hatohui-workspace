import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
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
import {
  STAGE_KEY_PATTERN,
  STAGE_LIMITS,
} from '@/modules/commission-stages/commission-stages.constants';

export class StageDto {
  @ApiProperty({
    description: 'Stable key payment steps point at; never "delivery"',
  })
  @IsString()
  @Matches(STAGE_KEY_PATTERN)
  @MaxLength(STAGE_LIMITS.key)
  key: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(STAGE_LIMITS.label)
  label: string;

  @ApiProperty({ nullable: true, type: String })
  @IsOptional()
  @IsString()
  @MaxLength(STAGE_LIMITS.description)
  description: string | null;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Typical working days',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(STAGE_LIMITS.days)
  days: number | null;

  @ApiProperty({ description: 'Off stages are left out of new orders' })
  @IsBoolean()
  active: boolean;
}

export class PaymentStepDto {
  @ApiProperty({ description: 'A stage key, or "delivery"' })
  @IsString()
  @Matches(STAGE_KEY_PATTERN)
  @MaxLength(STAGE_LIMITS.key)
  stageKey: string;

  @ApiProperty({ enum: PaymentAmountMode, enumName: 'PaymentAmountMode' })
  @IsEnum(PaymentAmountMode)
  mode: PaymentAmountMode;

  @ApiProperty({
    description:
      "Percent of the quote, or a sum in the currency's smallest unit",
  })
  @IsInt()
  @Min(1)
  @Max(STAGE_LIMITS.fixed)
  amount: number;
}

export class SaveStagePlanDto {
  @ApiProperty({ type: [StageDto] })
  @IsArray()
  @ArrayMaxSize(STAGE_LIMITS.stages)
  @ValidateNested({ each: true })
  @Type(() => StageDto)
  stages: StageDto[];

  @ApiProperty({ type: [PaymentStepDto] })
  @IsArray()
  @ArrayMaxSize(STAGE_LIMITS.payments)
  @ValidateNested({ each: true })
  @Type(() => PaymentStepDto)
  payments: PaymentStepDto[];
}

export class StagePlanDto {
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'The type asked for, or null for the shared list',
  })
  commissionTypeId: string | null;

  @ApiProperty({
    description:
      'Whether this type has its own list rather than the shared one',
  })
  ownList: boolean;

  @ApiProperty({
    description: 'True until the artist saves a list; the stages are a starter',
  })
  isStarter: boolean;

  @ApiProperty({ type: [StageDto] })
  stages: StageDto[];

  @ApiProperty({ type: [PaymentStepDto] })
  payments: PaymentStepDto[];

  @ApiProperty({
    type: [String],
    description: "The artist's types that use the shared list",
  })
  sharedTypeIds: string[];
}

export class StageTimingDto {
  @ApiProperty()
  key: string;

  @ApiProperty()
  label: string;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Days the artist set for this stage',
  })
  setDays: number | null;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Median whole days it really took; null with no finished run',
  })
  actualDays: number | null;

  @ApiProperty({ description: 'Finished orders this stage was timed on' })
  orders: number;
}

export class StageTimingsDto {
  @ApiProperty({ description: 'Finished orders for this list' })
  finishedOrders: number;

  @ApiProperty({ description: 'Finished orders needed before timings show' })
  minimumOrders: number;

  @ApiProperty({ description: 'Recent finished orders the timings read' })
  lookedAt: number;

  @ApiProperty({
    type: [StageTimingDto],
    description: "The list's active stages in order; empty below the minimum",
  })
  stages: StageTimingDto[];
}
