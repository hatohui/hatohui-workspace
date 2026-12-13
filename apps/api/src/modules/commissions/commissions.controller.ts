import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@/modules/auth/guards/auth.guard';
import { OptionalAuthGuard } from '@/modules/auth/guards/optional-auth.guard';
import { OptionalCurrentUser } from '@/modules/auth/decorators/optional-current-user.decorator';
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator';
import { AuthService } from '@/modules/auth/services/auth.service';
import type { User } from '@prisma/client';
import { CommissionsService } from '@/modules/commissions/services/commissions.service';
import {
  CreateClientNoteDto,
  UpdateClientPreferencesDto,
} from '@/modules/commissions/dto/commission-lookup.dto';
import {
  CommissionInboxCountsDto,
  CommissionPriorityOrderDto,
  CommissionQueryDto,
  PaginatedCommissionsDto,
} from '@/modules/commissions/dto/commission-query.dto';
import {
  AddReferenceAssetsDto,
  CommissionDto,
  CommissionPublicDto,
  CreatePrivateCommissionDto,
  DeliverCommissionDto,
  SendConfirmationEmailDto,
  SendQuoteDto,
  SubmitCommissionDto,
  SubmittedCommissionDto,
  UpdateCommissionPriorityDto,
  UpdateCommissionQuoteDto,
  UpdateCommissionStatusDto,
  UpdateCommissionStepDto,
  UpdateCommissionVisibilityDto,
  UpdatePaymentStatusDto,
} from '@/modules/commissions/dto/commission.dto';
import {
  CommissionDetailDto,
  CommissionPublicDetailDto,
} from '@/modules/commissions/dto/commission-detail.dto';
import {
  CommentDto,
  CreateCommentDto,
} from '@/modules/commissions/dto/comment.dto';
import { CommissionQueueDto } from '@/modules/commissions/dto/commission-queue.dto';
import {
  MyCommissionsDto,
  MyCommissionsQueryDto,
} from '@/modules/commissions/dto/my-commissions.dto';

@ApiTags('commissions')
@Controller('commissions')
export class CommissionsController {
  constructor(
    private readonly commissionsService: CommissionsService,
    private readonly auth: AuthService,
  ) {}

  @Post()
  @UseGuards(OptionalAuthGuard)
  @ApiOperation({
    operationId: 'submitCommission',
    summary: 'Submit a new commission request to an artist',
  })
  @ApiOkResponse({ type: SubmittedCommissionDto })
  submit(
    @Body() dto: SubmitCommissionDto,
    @OptionalCurrentUser() submitter: User | null,
  ): Promise<SubmittedCommissionDto> {
    return this.commissionsService.submit(dto, submitter);
  }

  @Post('private')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'createPrivateCommission',
    summary:
      'Artist creates a commission directly, without going through an opening',
  })
  @ApiOkResponse({ type: CommissionDto })
  async createPrivate(
    @Body() dto: CreatePrivateCommissionDto,
    @CurrentUser() user: User,
  ): Promise<CommissionDto> {
    await this.assertArtist(user);
    return this.commissionsService.createPrivate(user.id, dto);
  }

  @Get('queue')
  @ApiOperation({
    operationId: 'commissionQueue',
    summary: "Public timeline of an artist's non-hidden, active commissions",
  })
  @ApiOkResponse({ type: CommissionQueueDto })
  queue(@Query('artistId') artistId: string): Promise<CommissionQueueDto> {
    return this.commissionsService.queue(artistId);
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'myCommissions',
    summary:
      "The signed-in client's orders with an artist, found by their email",
  })
  @ApiOkResponse({ type: MyCommissionsDto })
  mine(
    @Query() query: MyCommissionsQueryDto,
    @CurrentUser() user: User,
  ): Promise<MyCommissionsDto> {
    return this.commissionsService.mine(user, query.artistId);
  }

  @Get('lookup/code/:code')
  @UseGuards(OptionalAuthGuard)
  @ApiOperation({
    operationId: 'lookupCommissionByCode',
    summary: "Get a client's commission by their private access code",
  })
  @ApiOkResponse({ type: CommissionPublicDetailDto })
  lookupByCode(
    @Param('code') code: string,
    @OptionalCurrentUser() viewer: User | null,
  ): Promise<CommissionPublicDetailDto> {
    return this.commissionsService.findByAccessCode(code, viewer);
  }

  @Post('lookup/code/:code/reference-assets')
  @ApiOperation({
    operationId: 'addCommissionReferenceAssets',
    summary: 'Client adds reference images to their commission',
  })
  @ApiOkResponse({ type: CommissionPublicDto })
  addReferenceAssets(
    @Param('code') code: string,
    @Body() dto: AddReferenceAssetsDto,
  ): Promise<CommissionPublicDto> {
    return this.commissionsService.addClientReferenceAssets(code, dto);
  }

  @Patch('lookup/code/:code/preferences')
  @ApiOperation({
    operationId: 'updateClientCommissionPreferences',
    summary: 'Client changes queue visibility or how to reach them',
  })
  @ApiOkResponse({ type: CommissionPublicDto })
  updateClientPreferences(
    @Param('code') code: string,
    @Body() dto: UpdateClientPreferencesDto,
  ): Promise<CommissionPublicDto> {
    return this.commissionsService.updateClientPreferences(code, dto);
  }

  @Post('lookup/code/:code/seen')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'markCommissionSeenByClient',
    summary: "Client opened their order: mark the artist's posts as seen",
  })
  markSeenByClient(@Param('code') code: string): Promise<void> {
    return this.commissionsService.markSeenByClient(code);
  }

  @Post('lookup/code/:code/notes')
  @ApiOperation({
    operationId: 'addClientCommissionNote',
    summary: 'Client leaves a note (e.g. confirming a sketch)',
  })
  @ApiOkResponse({ type: CommentDto })
  addClientNote(
    @Param('code') code: string,
    @Body() dto: CreateClientNoteDto,
  ): Promise<CommentDto> {
    return this.commissionsService.addClientNote(code, dto);
  }

  @Get()
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'commissions',
    summary: 'List your own commission requests',
  })
  @ApiOkResponse({ type: PaginatedCommissionsDto })
  list(
    @Query() query: CommissionQueryDto,
    @CurrentUser() user: User,
  ): Promise<PaginatedCommissionsDto> {
    return this.commissionsService.list(
      user.id,
      query.query,
      query.status,
      query.view,
      query.sort ?? 'createdAt',
      query.direction ?? 'desc',
      query.page ?? 1,
      query.pageSize ?? 20,
    );
  }

  @Get('inbox-counts')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'commissionInboxCounts',
    summary: 'How many requests are pending, accepted and declined',
  })
  @ApiOkResponse({ type: CommissionInboxCountsDto })
  inboxCounts(@CurrentUser() user: User): Promise<CommissionInboxCountsDto> {
    return this.commissionsService.inboxCounts(user.id);
  }

  @Put('priority-order')
  @HttpCode(204)
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'setCommissionPriorityOrder',
    summary: 'Save your custom order for requests, first to last',
  })
  setPriorityOrder(
    @Body() dto: CommissionPriorityOrderDto,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.commissionsService.setPriorityOrder(user.id, dto.ids);
  }

  @Post(':id/seen')
  @HttpCode(204)
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'markCommissionSeenByArtist',
    summary: "Artist opened a commission: mark the client's comments as seen",
  })
  markSeenByArtist(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.commissionsService.markSeenByArtist(user.id, id);
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'commission',
    summary:
      'Get one of your own commissions with its notes and status history',
  })
  @ApiOkResponse({ type: CommissionDetailDto })
  findOne(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ): Promise<CommissionDetailDto> {
    return this.commissionsService.findOne(user.id, id);
  }

  @Patch(':id/status')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'updateCommissionStatus',
    summary: "Change a commission's status",
  })
  @ApiOkResponse({ type: CommissionDto })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateCommissionStatusDto,
    @CurrentUser() user: User,
  ): Promise<CommissionDto> {
    return this.commissionsService.updateStatus(user.id, id, dto, user);
  }

  @Patch(':id/payment-status')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'updateCommissionPaymentStatus',
    summary: "Change a commission's payment status",
  })
  @ApiOkResponse({ type: CommissionDto })
  updatePaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentStatusDto,
    @CurrentUser() user: User,
  ): Promise<CommissionDto> {
    return this.commissionsService.updatePaymentStatus(user.id, id, dto);
  }

  @Patch(':id/step')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'updateCommissionStep',
    summary: 'Toggle one of the internal production checklist steps',
  })
  @ApiOkResponse({ type: CommissionDto })
  updateStep(
    @Param('id') id: string,
    @Body() dto: UpdateCommissionStepDto,
    @CurrentUser() user: User,
  ): Promise<CommissionDto> {
    return this.commissionsService.updateStep(user.id, id, dto);
  }

  @Patch(':id/quote')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'updateCommissionQuote',
    summary: "Update a commission's type, option, add-ons, and final quote",
  })
  @ApiOkResponse({ type: CommissionDto })
  updateQuote(
    @Param('id') id: string,
    @Body() dto: UpdateCommissionQuoteDto,
    @CurrentUser() user: User,
  ): Promise<CommissionDto> {
    return this.commissionsService.updateQuote(user.id, id, dto);
  }

  @Patch(':id/visibility')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'updateCommissionVisibility',
    summary: 'Show or hide a commission from any public showcase',
  })
  @ApiOkResponse({ type: CommissionDto })
  updateVisibility(
    @Param('id') id: string,
    @Body() dto: UpdateCommissionVisibilityDto,
    @CurrentUser() user: User,
  ): Promise<CommissionDto> {
    return this.commissionsService.updateVisibility(user.id, id, dto);
  }

  @Patch(':id/priority')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'updateCommissionPriority',
    summary: 'Set a custom triage sort order for a commission',
  })
  @ApiOkResponse({ type: CommissionDto })
  updatePriority(
    @Param('id') id: string,
    @Body() dto: UpdateCommissionPriorityDto,
    @CurrentUser() user: User,
  ): Promise<CommissionDto> {
    return this.commissionsService.updatePriority(user.id, id, dto.priority);
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  @HttpCode(204)
  @ApiOperation({
    operationId: 'deleteCommission',
    summary: 'Delete a commission and its uploaded reference images',
  })
  remove(@Param('id') id: string, @CurrentUser() user: User): Promise<void> {
    return this.commissionsService.remove(user.id, id);
  }

  @Post(':id/quote')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'sendCommissionQuote',
    summary:
      'Send the client a price, optionally with a message, and optionally accept at that price',
  })
  @ApiOkResponse({ type: CommissionDto })
  sendQuote(
    @Param('id') id: string,
    @Body() dto: SendQuoteDto,
    @CurrentUser() user: User,
  ): Promise<CommissionDto> {
    return this.commissionsService.sendQuote(user.id, id, dto, user);
  }

  @Post(':id/send-confirmation')
  @UseGuards(AuthGuard)
  @HttpCode(204)
  @ApiOperation({
    operationId: 'sendCommissionConfirmationEmail',
    summary:
      'Email the client asking them to confirm the accepted quote. Requires a note if the quote changed since acceptance.',
  })
  sendConfirmation(
    @Param('id') id: string,
    @Body() dto: SendConfirmationEmailDto,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.commissionsService.sendConfirmationEmail(user.id, id, dto);
  }

  @Post(':id/deliver')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'deliverCommission',
    summary:
      'Attach the final artwork as a progress entry and email it to the client',
  })
  @ApiOkResponse({ type: CommissionDto })
  deliver(
    @Param('id') id: string,
    @Body() dto: DeliverCommissionDto,
    @CurrentUser() user: User,
  ): Promise<CommissionDto> {
    return this.commissionsService.deliver(user.id, id, dto);
  }

  @Post(':id/notes')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'createCommissionNote',
    summary: 'Add an internal or client-facing note to a commission',
  })
  @ApiOkResponse({ type: CommentDto })
  addNote(
    @Param('id') id: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: User,
  ): Promise<CommentDto> {
    return this.commissionsService.addNote(user.id, id, dto);
  }

  private async assertArtist(user: User): Promise<void> {
    if (!(await this.auth.isArtist(user))) {
      throw new ForbiddenException('Artist access denied');
    }
  }
}
