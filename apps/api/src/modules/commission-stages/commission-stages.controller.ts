import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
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
import { CommissionStagesService } from '@/modules/commission-stages/services/commission-stages.service';
import { StageSuggestionsService } from '@/modules/commission-stages/services/stage-suggestions.service';
import {
  RunStageSuggestionsDto,
  StageIdeaStatus,
  StageSuggestionDto,
  StageSuggestionRunDto,
  StageSuggestionsDto,
} from '@/modules/commission-stages/dto/stage-suggestions.dto';
import {
  SaveStagePlanDto,
  StagePlanDto,
  StageTimingsDto,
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
    private readonly suggestions: StageSuggestionsService,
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

  @Get('mine/timings')
  @ApiOperation({
    operationId: 'myStageTimings',
    summary:
      'How long each stage really took on recent finished orders, next to the days set',
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: StageTimingsDto })
  async getTimings(
    @CurrentUser() user: User,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<StageTimingsDto> {
    await this.assertArtist(user);
    return this.stages.getTimings(user.id, commissionTypeId || null);
  }

  @Get('mine/suggestions')
  @ApiOperation({
    operationId: 'myStageSuggestions',
    summary:
      "The latest AI stage ideas for a list, and whether today's runs are used up",
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: StageSuggestionsDto })
  async getSuggestions(
    @CurrentUser() user: User,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<StageSuggestionsDto> {
    await this.assertArtist(user);
    return this.suggestions.getState(user.id, commissionTypeId || null);
  }

  @Post('mine/suggestions')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'runStageSuggestions',
    summary: 'Ask the AI for stage ideas; the list itself is not changed',
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: StageSuggestionRunDto })
  async runSuggestions(
    @CurrentUser() user: User,
    @Body() dto: RunStageSuggestionsDto,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<StageSuggestionRunDto> {
    await this.assertArtist(user);
    return this.suggestions.run(user.id, commissionTypeId || null, dto.locale);
  }

  @Post('mine/suggestions/:suggestionId/ideas/:ideaId/added')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'markStageIdeaAdded',
    summary: 'Record that an idea was added to the list',
  })
  @ApiOkResponse({ type: StageSuggestionDto })
  async markAdded(
    @CurrentUser() user: User,
    @Param('suggestionId') suggestionId: string,
    @Param('ideaId') ideaId: string,
  ): Promise<StageSuggestionDto> {
    await this.assertArtist(user);
    return this.suggestions.setIdeaStatus(
      user.id,
      suggestionId,
      ideaId,
      StageIdeaStatus.ADDED,
    );
  }

  @Post('mine/suggestions/:suggestionId/ideas/:ideaId/dismissed')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'dismissStageIdea',
    summary: 'Dismiss an idea',
  })
  @ApiOkResponse({ type: StageSuggestionDto })
  async dismiss(
    @CurrentUser() user: User,
    @Param('suggestionId') suggestionId: string,
    @Param('ideaId') ideaId: string,
  ): Promise<StageSuggestionDto> {
    await this.assertArtist(user);
    return this.suggestions.setIdeaStatus(
      user.id,
      suggestionId,
      ideaId,
      StageIdeaStatus.DISMISSED,
    );
  }

  private async assertArtist(user: User): Promise<void> {
    if (!(await this.auth.isArtist(user))) {
      throw new ForbiddenException('Artist access denied');
    }
  }
}
