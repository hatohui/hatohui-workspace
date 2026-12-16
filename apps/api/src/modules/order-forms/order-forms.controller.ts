import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { User } from '@prisma/client';
import { AuthGuard } from '@/modules/auth/guards/auth.guard';
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator';
import { AuthService } from '@/modules/auth/services/auth.service';
import { OrderFormsService } from '@/modules/order-forms/services/order-forms.service';
import {
  EstimateOrderFormDto,
  OrderFormDto,
  OrderFormEstimateDto,
  OrderFormSummaryDto,
  SaveOrderFormDto,
} from '@/modules/order-forms/dto/order-form.dto';

const TYPE_QUERY = {
  name: 'commissionTypeId',
  required: false,
  type: String,
  description: "Leave out for the artist's default form",
} as const;

@ApiTags('order-forms')
@Controller('order-forms')
export class OrderFormsController {
  constructor(
    private readonly forms: OrderFormsService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'publishedOrderForm',
    summary:
      "The form clients fill for a commission type, or the artist's default form when the type has none",
  })
  @ApiQuery({ name: 'artistId', required: true, type: String })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: OrderFormDto })
  getPublished(
    @Query('artistId') artistId: string,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<OrderFormDto> {
    return this.forms.getPublished(artistId, commissionTypeId || null);
  }

  @Post('estimate')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'estimateOrderForm',
    summary: "Price range of a client's answers to a published form",
  })
  @ApiQuery({ name: 'artistId', required: true, type: String })
  @ApiOkResponse({ type: OrderFormEstimateDto })
  estimate(
    @Query('artistId') artistId: string,
    @Body() dto: EstimateOrderFormDto,
  ): Promise<OrderFormEstimateDto> {
    return this.forms.estimate(artistId, dto);
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'myOrderForms',
    summary: 'Your forms, one row per commission type plus the default form',
  })
  @ApiOkResponse({ type: [OrderFormSummaryDto] })
  async listMine(@CurrentUser() user: User): Promise<OrderFormSummaryDto[]> {
    await this.assertArtist(user);
    return this.forms.listMine(user.id);
  }

  @Get('mine/draft')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'myOrderFormDraft',
    summary: 'Your working copy of a form, started from the live one',
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: OrderFormDto })
  async getDraft(
    @CurrentUser() user: User,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<OrderFormDto> {
    await this.assertArtist(user);
    return this.forms.getDraft(user.id, commissionTypeId || null);
  }

  @Put('mine/draft')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'saveOrderFormDraft',
    summary: 'Save every question of your working copy, in order',
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: OrderFormDto })
  async saveDraft(
    @CurrentUser() user: User,
    @Body() dto: SaveOrderFormDto,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<OrderFormDto> {
    await this.assertArtist(user);
    return this.forms.saveDraft(
      user.id,
      commissionTypeId || null,
      dto.fields,
      dto.basePrice,
      { exampleTag: dto.exampleTag, examplesHidden: dto.examplesHidden },
    );
  }

  @Delete('mine/draft')
  @UseGuards(AuthGuard)
  @HttpCode(204)
  @ApiOperation({
    operationId: 'discardOrderFormDraft',
    summary: 'Throw away unpublished edits',
  })
  @ApiQuery(TYPE_QUERY)
  async discardDraft(
    @CurrentUser() user: User,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<void> {
    await this.assertArtist(user);
    return this.forms.discardDraft(user.id, commissionTypeId || null);
  }

  @Post('mine/publish')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'publishOrderForm',
    summary: 'Show your working copy to clients as the next version',
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: OrderFormDto })
  async publish(
    @CurrentUser() user: User,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<OrderFormDto> {
    await this.assertArtist(user);
    return this.forms.publish(user.id, commissionTypeId || null);
  }

  private async assertArtist(user: User): Promise<void> {
    if (!(await this.auth.isArtist(user))) {
      throw new ForbiddenException('Artist access denied');
    }
  }
}
