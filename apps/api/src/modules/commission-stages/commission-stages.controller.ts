import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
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
import { CommissionStagesService } from '@/modules/commission-stages/services/commission-stages.service';
import {
  SaveStagePlanDto,
  StagePlanDto,
} from '@/modules/commission-stages/dto/stage-plan.dto';

const TYPE_QUERY = {
  name: 'commissionTypeId',
  required: false,
  type: String,
  description: 'Leave out for the shared list',
} as const;

@ApiTags('commission-stages')
@Controller('commission-stages')
@UseGuards(AuthGuard)
export class CommissionStagesController {
  constructor(
    private readonly stages: CommissionStagesService,
    private readonly auth: AuthService,
  ) {}

  @Get('mine')
  @ApiOperation({
    operationId: 'myStagePlan',
    summary: 'The stages and payment steps a commission type follows',
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: StagePlanDto })
  async get(
    @CurrentUser() user: User,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<StagePlanDto> {
    await this.assertArtist(user);
    return this.stages.getPlan(user.id, commissionTypeId || null);
  }

  @Put('mine')
  @ApiOperation({
    operationId: 'saveStagePlan',
    summary:
      "Save every stage and payment step, in order; for a type this makes the type's own list",
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: StagePlanDto })
  async save(
    @CurrentUser() user: User,
    @Body() dto: SaveStagePlanDto,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<StagePlanDto> {
    await this.assertArtist(user);
    return this.stages.savePlan(user.id, commissionTypeId || null, dto);
  }

  @Delete('mine')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'useSharedStagePlan',
    summary: "Delete a type's own list so it follows the shared one again",
  })
  @ApiQuery({ ...TYPE_QUERY, required: true })
  async useShared(
    @CurrentUser() user: User,
    @Query('commissionTypeId') commissionTypeId: string,
  ): Promise<void> {
    await this.assertArtist(user);
    return this.stages.useShared(user.id, commissionTypeId);
  }

  private async assertArtist(user: User): Promise<void> {
    if (!(await this.auth.isArtist(user))) {
      throw new ForbiddenException('Artist access denied');
    }
  }
}
