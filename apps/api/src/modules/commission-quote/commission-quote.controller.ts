import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { User } from '@prisma/client';
import { AuthGuard } from '@/modules/auth/guards/auth.guard';
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator';
import { QuoteReviewService } from '@/modules/commission-quote/services/quote-review.service';
import {
  QuoteReviewDto,
  SendQuotePlanDto,
} from '@/modules/commission-quote/dto/quote-review.dto';

@ApiTags('commission-quote')
@Controller('commissions/:id/quote-review')
@UseGuards(AuthGuard)
export class CommissionQuoteController {
  constructor(private readonly quotes: QuoteReviewService) {}

  @Get()
  @ApiOperation({
    operationId: 'quoteReview',
    summary:
      "An accepted order's quote: the AI draft, your prices and what was sent",
  })
  @ApiOkResponse({ type: QuoteReviewDto })
  get(@Param('id') id: string, @CurrentUser() user: User) {
    return this.quotes.review(user.id, id);
  }

  @Post('draft')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'draftQuoteAgain',
    summary: 'Ask for a new AI draft of this quote',
  })
  @ApiOkResponse({ type: QuoteReviewDto })
  draft(@Param('id') id: string, @CurrentUser() user: User) {
    return this.quotes.draftAgain(user.id, id);
  }

  @Post('discard')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'discardQuoteDraft',
    summary: 'Throw away the AI draft',
  })
  @ApiOkResponse({ type: QuoteReviewDto })
  discard(@Param('id') id: string, @CurrentUser() user: User) {
    return this.quotes.discard(user.id, id);
  }

  @Post('send')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'sendQuotePlan',
    summary:
      'Email the client the reviewed price, stages, payment steps and finish date',
  })
  @ApiOkResponse({ type: QuoteReviewDto })
  send(
    @Param('id') id: string,
    @Body() dto: SendQuotePlanDto,
    @CurrentUser() user: User,
  ) {
    return this.quotes.send(user.id, id, dto);
  }

  @Post('agreed')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'markQuoteAgreed',
    summary: 'The client agreed over DM: start the order on its first stage',
  })
  @ApiOkResponse({ type: QuoteReviewDto })
  agreed(@Param('id') id: string, @CurrentUser() user: User) {
    return this.quotes.markAgreed(user.id, id, user);
  }
}

@ApiTags('commission-quote')
@Controller('commissions/lookup/code/:code/quote')
export class ClientQuoteController {
  constructor(private readonly quotes: QuoteReviewService) {}

  @Post('agree')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'agreeToQuote',
    summary: 'The client agrees to their quote: the order starts',
  })
  agree(@Param('code') code: string): Promise<void> {
    return this.quotes.agreeByCode(code);
  }
}
