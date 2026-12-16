import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  CommissionOpeningCloseReason,
  CommissionOpeningEndMode,
  CommissionOpeningStatus,
} from '@prisma/client';
import { OPENING_TITLE_MAX } from '@/modules/commission-openings/commission-openings.constants';

export class CommissionOpeningDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  artistId: string;

  @ApiProperty({ enum: CommissionOpeningStatus })
  status: CommissionOpeningStatus;

  @ApiProperty({ enum: CommissionOpeningEndMode })
  endMode: CommissionOpeningEndMode;

  @ApiProperty({ nullable: true, type: String })
  scheduledAt: string | null;

  @ApiProperty({ nullable: true, type: String })
  openedAt: string | null;

  @ApiProperty({ nullable: true, type: String })
  closedAt: string | null;

  @ApiProperty({
    nullable: true,
    description: 'Closes automatically once this many slots are taken',
  })
  slotCap: number | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description:
      'Closes automatically at this time (TIME_LIMIT, SLOT_CAP_OR_TIME)',
  })
  closesAt: string | null;

  @ApiProperty({
    nullable: true,
    enum: CommissionOpeningCloseReason,
    description: 'Why a closed opening closed',
  })
  closeReason: CommissionOpeningCloseReason | null;

  @ApiProperty({
    description: 'How many pending requests were declined when it closed',
  })
  declinedAtClose: number;

  @ApiProperty({
    description:
      'How many non-pending, non-declined commissions this opening has taken',
  })
  slotsTaken: number;

  @ApiProperty({
    description:
      'Requests still waiting on this opening; closing it declines them',
  })
  pendingCount: number;

  @ApiProperty({ nullable: true, type: String })
  postTitle: string | null;

  @ApiProperty({ nullable: true, type: Object })
  postBody: object | null;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;
}

export class UpsertCommissionOpeningDto {
  @ApiProperty({ enum: CommissionOpeningEndMode })
  @IsEnum(CommissionOpeningEndMode)
  endMode: CommissionOpeningEndMode;

  @ApiProperty({
    required: false,
    description:
      'When to open — omit to open immediately, set in the future to schedule',
  })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @ApiProperty({
    required: false,
    description: 'Required when endMode is SLOT_CAP or SLOT_CAP_OR_TIME',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(999)
  slotCap?: number;

  @ApiProperty({
    required: false,
    description: 'Required when endMode is TIME_LIMIT or SLOT_CAP_OR_TIME',
  })
  @IsOptional()
  @IsDateString()
  closesAt?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(OPENING_TITLE_MAX)
  postTitle?: string;

  @ApiProperty({ required: false, type: Object })
  @IsOptional()
  @IsObject()
  postBody?: object;
}
