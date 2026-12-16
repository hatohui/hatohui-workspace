import {
  Body,
  Controller,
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
import { ArtistTermsService } from '@/modules/artist-terms/services/artist-terms.service';
import {
  CurrentTermsDto,
  SaveTermsDraftDto,
  TermsEditorDto,
  TermsScopeDto,
  TermsVersionDto,
} from '@/modules/artist-terms/dto/artist-terms.dto';

const TYPE_QUERY = {
  name: 'commissionTypeId',
  required: false,
  type: String,
  description: "Leave out for the artist's terms for all types",
} as const;

@ApiTags('artist-terms')
@Controller('artist-terms')
export class ArtistTermsController {
  constructor(
    private readonly terms: ArtistTermsService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'currentArtistTerms',
    summary:
      "The terms a new order accepts: the type's own, else the artist's terms for all types",
  })
  @ApiQuery({ name: 'artistId', required: true, type: String })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: CurrentTermsDto })
  getCurrent(
    @Query('artistId') artistId: string,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<CurrentTermsDto> {
    return this.terms.getCurrent(artistId, commissionTypeId || null);
  }

  @Get('versions/:id')
  @ApiOperation({
    operationId: 'artistTermsVersion',
    summary: 'A published version of terms, as clients see it',
  })
  @ApiOkResponse({ type: TermsVersionDto })
  getVersion(@Param('id') id: string): Promise<TermsVersionDto> {
    return this.terms.getPublicVersion(id);
  }

  @Get('mine/scopes')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'myTermsScopes',
    summary: 'Your terms for all types, plus each type with its own terms',
  })
  @ApiOkResponse({ type: [TermsScopeDto] })
  async listScopes(@CurrentUser() user: User): Promise<TermsScopeDto[]> {
    await this.assertArtist(user);
    return this.terms.listScopes(user.id);
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'myTerms',
    summary: 'Your draft, live version and version history',
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: TermsEditorDto })
  async getMine(
    @CurrentUser() user: User,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<TermsEditorDto> {
    await this.assertArtist(user);
    return this.terms.getEditor(user.id, commissionTypeId || null);
  }

  @Put('mine/draft')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'saveTermsDraft',
    summary: 'Save every section of your working copy, in order',
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: TermsEditorDto })
  async saveDraft(
    @CurrentUser() user: User,
    @Body() dto: SaveTermsDraftDto,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<TermsEditorDto> {
    await this.assertArtist(user);
    return this.terms.saveDraft(
      user.id,
      commissionTypeId || null,
      dto.sections,
    );
  }

  @Post('mine/publish')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'publishTerms',
    summary: 'Make your working copy the version new orders accept',
  })
  @ApiQuery(TYPE_QUERY)
  @ApiOkResponse({ type: TermsEditorDto })
  async publish(
    @CurrentUser() user: User,
    @Query('commissionTypeId') commissionTypeId?: string,
  ): Promise<TermsEditorDto> {
    await this.assertArtist(user);
    return this.terms.publish(user.id, commissionTypeId || null);
  }

  @Get('mine/versions/:id')
  @UseGuards(AuthGuard)
  @ApiOperation({
    operationId: 'myTermsVersion',
    summary: 'One of your versions with every section, to compare',
  })
  @ApiOkResponse({ type: TermsVersionDto })
  async getMyVersion(
    @CurrentUser() user: User,
    @Param('id') id: string,
  ): Promise<TermsVersionDto> {
    await this.assertArtist(user);
    return this.terms.getMyVersion(user.id, id);
  }

  private async assertArtist(user: User): Promise<void> {
    if (!(await this.auth.isArtist(user))) {
      throw new ForbiddenException('Artist access denied');
    }
  }
}
