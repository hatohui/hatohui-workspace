import { ApiProperty } from '@nestjs/swagger';
import { CommissionDto, CommissionPublicDto } from './commission.dto';
import { CommentDto } from './comment.dto';
import { CommissionStatusHistoryDto } from './commission-history.dto';
import { CommissionQueuePlacementDto } from './commission-queue.dto';
import { OrderPlanDto } from '@/modules/commission-plan/dto/order-plan.dto';

export class CommissionDetailDto extends CommissionDto {
  @ApiProperty({ type: CommentDto, isArray: true })
  comments: CommentDto[];

  @ApiProperty({ type: CommissionStatusHistoryDto, isArray: true })
  history: CommissionStatusHistoryDto[];

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'When the retention purge is due; null if none is scheduled',
  })
  purgeAt: string | null;
}

export class CommissionPublicDetailDto extends CommissionPublicDto {
  @ApiProperty({ example: 'Jane Doe' })
  clientName: string;

  @ApiProperty({
    type: CommissionQueuePlacementDto,
    nullable: true,
    description: 'Where this sits in the public queue; null when not queued',
  })
  queue: CommissionQueuePlacementDto | null;

  @ApiProperty({ type: CommentDto, isArray: true })
  comments: CommentDto[];

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'When the retention purge is due; null if none is scheduled',
  })
  purgeAt: string | null;

  @ApiProperty({ example: 'jane@example.com' })
  clientEmail: string;

  @ApiProperty({ example: 'Hatohui' })
  artistName: string;

  @ApiProperty({ nullable: true, type: String })
  quoteSentAt: string | null;

  @ApiProperty({ nullable: true, type: String })
  quoteAgreedAt: string | null;

  @ApiProperty({
    type: OrderPlanDto,
    nullable: true,
    description:
      "The order's stages and payment steps; null until the artist plans them",
  })
  plan: OrderPlanDto | null;

  @ApiProperty({
    nullable: true,
    type: Boolean,
    description:
      'Whether the signed-in viewer owns this order by email; null when signed out',
  })
  isViewersOrder: boolean | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description: "The signed-in viewer's own email; null when signed out",
  })
  viewerEmail: string | null;
}
