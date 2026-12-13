import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { CommissionStatus } from '@prisma/client';
import { CommissionQueuePlacementDto } from '@/modules/commissions/dto/commission-queue.dto';

export class MyCommissionsQueryDto {
  @ApiProperty({ description: 'Artist whose orders to list' })
  @IsString()
  artistId: string;
}

export class MyCommissionDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'PLVANE' })
  publicCode: string;

  @ApiProperty({ description: 'Private code for the order page' })
  accessCode: string;

  @ApiProperty({ enum: CommissionStatus, enumName: 'CommissionStatus' })
  status: CommissionStatus;

  @ApiProperty({ nullable: true, type: String })
  commissionTypeKey: string | null;

  @ApiProperty({ nullable: true, type: String })
  commissionTypeLabel: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Latest picture the client can see, if any',
  })
  imageUrl: string | null;

  @ApiProperty({ nullable: true, type: String })
  deadline: string | null;

  @ApiProperty({ nullable: true, type: String })
  quoteSentAt: string | null;

  @ApiProperty({ nullable: true, type: String })
  deliveredAt: string | null;

  @ApiProperty({ type: CommissionQueuePlacementDto, nullable: true })
  queue: CommissionQueuePlacementDto | null;

  @ApiProperty()
  createdAt: string;
}

export class MyCommissionsDto {
  @ApiProperty({ description: 'The signed-in email the orders were found by' })
  email: string;

  @ApiProperty({ type: MyCommissionDto, isArray: true })
  active: MyCommissionDto[];

  @ApiProperty({
    type: MyCommissionDto,
    isArray: true,
    description: 'Requests still waiting on the artist',
  })
  waiting: MyCommissionDto[];

  @ApiProperty({ type: MyCommissionDto, isArray: true })
  delivered: MyCommissionDto[];
}
