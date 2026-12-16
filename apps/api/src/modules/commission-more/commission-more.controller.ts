import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  Post,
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
import { OptionalAuthGuard } from '@/modules/auth/guards/optional-auth.guard';
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator';
import { OptionalCurrentUser } from '@/modules/auth/decorators/optional-current-user.decorator';
import { AuthService } from '@/modules/auth/services/auth.service';
import { CommissionMoreService } from '@/modules/commission-more/services/commission-more.service';
import { MoreRequestRateLimitGuard } from '@/modules/commission-more/guards/more-request-rate-limit.guard';
import {
  ArtistMoreRequestDto,
  ClientMoreRequestDto,
  MoreRequestDto,
  MoreRequestSentDto,
  RequestMoreFromFormDto,
  RequestMorePiecesDto,
  UnconfirmedLimitDto,
} from '@/modules/commission-more/dto/commission-more.dto';

@ApiTags('commission-more')
@Controller('commission-more')
export class CommissionMoreController {
  constructor(
    private readonly more: CommissionMoreService,
    private readonly auth: AuthService,
  ) {}

  @Get('limit')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'myUnconfirmedLimit',
    summary: 'How many of your requests wait on this artist, and the limit',
  })
  @ApiQuery({ name: 'artistId', required: true, type: String })
  @ApiOkResponse({ type: UnconfirmedLimitDto })
  limit(
    @Query('artistId') artistId: string,
    @CurrentUser() user: User,
  ): Promise<UnconfirmedLimitDto> {
    return this.more.limitForUser(user, artistId);
  }

  @Post()
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, MoreRequestRateLimitGuard)
  @ApiOperation({
    operationId: 'requestMorePieces',
    summary:
      'From the order form at the limit: ask the artist for more pieces. Creates no order',
  })
  @ApiOkResponse({ type: MoreRequestSentDto })
  requestFromForm(
    @Body() dto: RequestMoreFromFormDto,
    @OptionalCurrentUser() user: User | null,
  ): Promise<MoreRequestSentDto> {
    return this.more.requestFromForm(dto, user);
  }

  @Get('code/:code')
  @ApiOperation({
    operationId: 'orderMoreRequest',
    summary: "The open request for more pieces on the client's order",
  })
  @ApiOkResponse({ type: ClientMoreRequestDto })
  openByCode(@Param('code') code: string): Promise<ClientMoreRequestDto> {
    return this.more.openByCode(code);
  }

  @Post('code/:code')
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, MoreRequestRateLimitGuard)
  @ApiOperation({
    operationId: 'requestMorePiecesForOrder',
    summary: "From the client's order page: ask the artist for more pieces",
  })
  @ApiOkResponse({ type: MoreRequestDto })
  requestByCode(
    @Param('code') code: string,
    @Body() dto: RequestMorePiecesDto,
  ): Promise<MoreRequestDto> {
    return this.more.requestByCode(code, dto);
  }

  @Get('orders/:commissionId')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'orderMoreRequests',
    summary: "Requests for more pieces on one of the artist's orders",
  })
  @ApiOkResponse({ type: ArtistMoreRequestDto, isArray: true })
  async listForOrder(
    @Param('commissionId') commissionId: string,
    @CurrentUser() user: User,
  ): Promise<ArtistMoreRequestDto[]> {
    await this.assertArtist(user);
    return this.more.listForOrder(user.id, commissionId);
  }

  @Get('clients/:clientId')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'clientMoreRequests',
    summary: "A client's requests for more pieces across the artist's orders",
  })
  @ApiOkResponse({ type: ArtistMoreRequestDto, isArray: true })
  async listForClient(
    @Param('clientId') clientId: string,
    @CurrentUser() user: User,
  ): Promise<ArtistMoreRequestDto[]> {
    await this.assertArtist(user);
    return this.more.listForClient(user.id, clientId);
  }

  @Post(':id/handled')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'markMoreRequestHandled',
    summary: 'The artist reached out about more pieces',
  })
  @ApiOkResponse({ type: ArtistMoreRequestDto })
  async markHandled(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ): Promise<ArtistMoreRequestDto> {
    await this.assertArtist(user);
    return this.more.markHandled(user.id, id);
  }

  private async assertArtist(user: User): Promise<void> {
    if (!(await this.auth.isArtist(user))) {
      throw new ForbiddenException('Only artists can do this');
    }
  }
}
