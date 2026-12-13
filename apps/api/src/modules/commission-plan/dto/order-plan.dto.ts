import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PaymentAmountMode, PaymentStatus } from '@prisma/client';
import { PLAN_LIMITS } from '@/modules/commission-plan/commission-plan.constants';

export enum OrderStageState {
  DONE = 'DONE',
  CURRENT = 'CURRENT',
  NEXT = 'NEXT',
  SKIPPED = 'SKIPPED',
}

export class OrderStageDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  key: string;

  @ApiProperty()
  label: string;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Typical working days',
  })
  days: number | null;

  @ApiProperty()
  position: number;

  @ApiProperty({ nullable: true, type: String })
  startedAt: string | null;

  @ApiProperty({ nullable: true, type: String })
  doneAt: string | null;

  @ApiProperty({ enum: OrderStageState, enumName: 'OrderStageState' })
  state: OrderStageState;
}

export class OrderPaymentDto {
  @ApiProperty()
  id: string;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'The artist\'s name for the step, such as "Deposit"',
  })
  label: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'The stage it is due at; null means before delivery',
  })
  stageId: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Label of that stage; null means before delivery',
  })
  stageLabel: string | null;

  @ApiProperty({ enum: PaymentAmountMode, enumName: 'PaymentAmountMode' })
  mode: PaymentAmountMode;

  @ApiProperty({
    description: "Percent, or a sum in the currency's smallest unit",
  })
  value: number;

  @ApiProperty({ description: "What is owed, in the currency's smallest unit" })
  amount: number;

  @ApiProperty({ nullable: true, type: String })
  paidAt: string | null;

  @ApiProperty({ nullable: true, type: String })
  note: string | null;

  @ApiProperty({ description: 'Whether the order has reached its stage' })
  isDue: boolean;
}

export class OrderPlanDto {
  @ApiProperty()
  commissionId: string;

  @ApiProperty({ description: 'Whether stages were copied onto the order' })
  planned: boolean;

  @ApiProperty()
  currency: string;

  @ApiProperty({
    nullable: true,
    type: String,
    description:
      'The stage being worked on; null before work or once all are done',
  })
  currentStageId: string | null;

  @ApiProperty({
    description: 'Work started and every stage is done or skipped',
  })
  allDone: boolean;

  @ApiProperty({
    description: "Sum of the steps, in the currency's smallest unit",
  })
  total: number;

  @ApiProperty({
    description: "Sum of paid steps, in the currency's smallest unit",
  })
  paid: number;

  @ApiProperty({
    enum: PaymentStatus,
    enumName: 'PaymentStatus',
    nullable: true,
    description: 'From the steps; null when there are none',
  })
  paymentStatus: PaymentStatus | null;

  @ApiProperty({ type: OrderStageDto, isArray: true })
  stages: OrderStageDto[];

  @ApiProperty({ type: OrderPaymentDto, isArray: true })
  payments: OrderPaymentDto[];
}

export class AddOrderStageDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(PLAN_LIMITS.label)
  label: string;

  @ApiProperty({
    required: false,
    nullable: true,
    type: String,
    description: 'Stage to add it after; null or left out adds it first',
  })
  @IsOptional()
  @IsString()
  afterStageId?: string | null;
}

export class UpdateOrderStageDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(PLAN_LIMITS.label)
  label?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  skipped?: boolean;
}

export class MarkPaymentPaidDto {
  @ApiProperty({ required: false, description: 'Such as how it was paid' })
  @IsOptional()
  @IsString()
  @MaxLength(PLAN_LIMITS.note)
  note?: string;
}
