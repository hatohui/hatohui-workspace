import {
  Body,
  Controller,
  Delete,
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
import { AuthGuard } from '@/modules/auth/guards/auth.guard';
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator';
import { AuthService } from '@/modules/auth/services/auth.service';
import type { User } from '@prisma/client';
import { CommissionFollowersService } from '@/modules/commission-followers/services/commission-followers.service';
import {
  CommissionFollowerDto,
  FollowMeDto,
  FollowResultDto,
  MyFollowDto,
  SubscribeCommissionFollowerDto,
  UnsubscribeInfoDto,
} from '@/modules/commission-followers/dto/commission-follower.dto';

@ApiTags('commission-followers')
@Controller('commission-followers')
export class CommissionFollowersController {
  constructor(
    private readonly followersService: CommissionFollowersService,
    private readonly auth: AuthService,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({
    operationId: 'subscribeToCommissionOpenings',
    summary: "Subscribe an email to an artist's opening announcements",
  })
  @ApiOkResponse({ type: FollowResultDto })
  subscribe(
    @Body() dto: SubscribeCommissionFollowerDto,
  ): Promise<FollowResultDto> {
    return this.followersService.subscribe(dto.artistId, dto.email);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'myCommissionFollow',
    summary: 'Whether your account email follows this artist',
  })
  @ApiQuery({ name: 'artistId', required: true, type: String })
  @ApiOkResponse({ type: MyFollowDto })
  mine(
    @CurrentUser() user: User,
    @Query('artistId') artistId: string,
  ): Promise<MyFollowDto> {
    return this.followersService.mine(artistId, user.email);
  }

  @Post('me')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'followCommissionsAsMe',
    summary: 'Follow an artist with your account email',
  })
  @ApiOkResponse({ type: FollowResultDto })
  followAsMe(
    @CurrentUser() user: User,
    @Body() dto: FollowMeDto,
  ): Promise<FollowResultDto> {
    return this.followersService.subscribe(dto.artistId, user.email);
  }

  @Delete('me')
  @HttpCode(204)
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'unfollowCommissionsAsMe',
    summary: 'Stop opening emails to your account email',
  })
  @ApiQuery({ name: 'artistId', required: true, type: String })
  async unfollowAsMe(
    @CurrentUser() user: User,
    @Query('artistId') artistId: string,
  ): Promise<void> {
    await this.followersService.stop(artistId, user.email);
  }

  @Get('unsubscribe/:token')
  @ApiOperation({
    operationId: 'commissionUnsubscribeInfo',
    summary: 'Who an unsubscribe link belongs to; changes nothing',
  })
  @ApiOkResponse({ type: UnsubscribeInfoDto })
  unsubscribeInfo(@Param('token') token: string): Promise<UnsubscribeInfoDto> {
    return this.followersService.unsubscribeInfo(token);
  }

  @Post('unsubscribe/:token')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'unsubscribeFromCommissionOpenings',
    summary: 'Unsubscribe via the link sent in an announcement email',
  })
  async unsubscribe(@Param('token') token: string): Promise<void> {
    await this.followersService.setByToken(token, false);
  }

  @Post('unsubscribe/:token/undo')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'resubscribeToCommissionOpenings',
    summary: 'Follow again from the same unsubscribe link',
  })
  async resubscribe(@Param('token') token: string): Promise<void> {
    await this.followersService.setByToken(token, true);
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'myCommissionFollowers',
    summary: 'List your active followers',
  })
  @ApiOkResponse({ type: CommissionFollowerDto, isArray: true })
  async listMine(@CurrentUser() user: User): Promise<CommissionFollowerDto[]> {
    if (!(await this.auth.isArtist(user))) {
      throw new ForbiddenException('Artist access denied');
    }
    return this.followersService.listMine(user.id);
  }
}
