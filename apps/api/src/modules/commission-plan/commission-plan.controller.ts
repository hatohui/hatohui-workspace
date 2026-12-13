import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { User } from '@prisma/client';
import { AuthGuard } from '@/modules/auth/guards/auth.guard';
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator';
import { OrderPlanService } from '@/modules/commission-plan/services/order-plan.service';
import {
  AddOrderStageDto,
  MarkPaymentPaidDto,
  OrderPlanDto,
  UpdateOrderStageDto,
} from '@/modules/commission-plan/dto/order-plan.dto';

@ApiTags('commission-plan')
@Controller('commissions/:id/plan')
@UseGuards(AuthGuard)
export class CommissionPlanController {
  constructor(private readonly plans: OrderPlanService) {}

  @Get()
  @ApiOperation({
    operationId: 'orderPlan',
    summary: "One of your orders' stages and payment steps",
  })
  @ApiOkResponse({ type: OrderPlanDto })
  get(@Param('id') id: string, @CurrentUser() user: User) {
    return this.plans.get(user.id, id);
  }

  @Post('start')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'startOrderWork',
    summary:
      'Copy your stages and payment steps onto the order if needed and start its first stage',
  })
  @ApiOkResponse({ type: OrderPlanDto })
  start(@Param('id') id: string, @CurrentUser() user: User) {
    return this.plans.start(user.id, id, user.id);
  }

  @Post('finish-stage')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'finishOrderStage',
    summary: 'Mark the current stage done and start the next one',
  })
  @ApiOkResponse({ type: OrderPlanDto })
  finishStage(@Param('id') id: string, @CurrentUser() user: User) {
    return this.plans.finishCurrent(user.id, id);
  }

  @Post('stages')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'addOrderStage',
    summary: 'Add a stage to this order only',
  })
  @ApiOkResponse({ type: OrderPlanDto })
  addStage(
    @Param('id') id: string,
    @Body() dto: AddOrderStageDto,
    @CurrentUser() user: User,
  ) {
    return this.plans.addStage(user.id, id, dto);
  }

  @Patch('stages/:stageId')
  @ApiOperation({
    operationId: 'updateOrderStage',
    summary: 'Rename, skip or bring back a stage on this order',
  })
  @ApiOkResponse({ type: OrderPlanDto })
  updateStage(
    @Param('id') id: string,
    @Param('stageId') stageId: string,
    @Body() dto: UpdateOrderStageDto,
    @CurrentUser() user: User,
  ) {
    return this.plans.updateStage(user.id, id, stageId, dto);
  }

  @Post('stages/:stageId/current')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'moveOrderToStage',
    summary: 'Make a stage the one being worked on',
  })
  @ApiOkResponse({ type: OrderPlanDto })
  moveTo(
    @Param('id') id: string,
    @Param('stageId') stageId: string,
    @CurrentUser() user: User,
  ) {
    return this.plans.moveTo(user.id, id, stageId);
  }

  @Post('payments/:paymentId/paid')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'markOrderPaymentPaid',
    summary: 'Mark a payment step paid',
  })
  @ApiOkResponse({ type: OrderPlanDto })
  markPaid(
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
    @Body() dto: MarkPaymentPaidDto,
    @CurrentUser() user: User,
  ) {
    return this.plans.markPaid(user.id, id, paymentId, dto);
  }

  @Delete('payments/:paymentId/paid')
  @ApiOperation({
    operationId: 'markOrderPaymentUnpaid',
    summary: 'Mark a payment step not paid',
  })
  @ApiOkResponse({ type: OrderPlanDto })
  markUnpaid(
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
    @CurrentUser() user: User,
  ) {
    return this.plans.markUnpaid(user.id, id, paymentId);
  }
}
