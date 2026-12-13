import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AiSuggestionKind } from '@prisma/client';
import { AI_SUPPORTED_LOCALES, type AiLocale } from '@/modules/ai/ai.constants';

export enum StageIdeaStatus {
  PENDING = 'PENDING',
  ADDED = 'ADDED',
  DISMISSED = 'DISMISSED',
}

export class StageIdeaDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ description: 'Stage key to use if the idea is added' })
  key: string;

  @ApiProperty()
  label: string;

  @ApiProperty({ nullable: true, type: String })
  description: string | null;

  @ApiProperty({ nullable: true, type: Number })
  days: number | null;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Stage key the idea goes after; null for first',
  })
  afterKey: string | null;

  @ApiProperty({ description: 'Why, in one short line' })
  reason: string;

  @ApiProperty({ enum: StageIdeaStatus, enumName: 'StageIdeaStatus' })
  status: StageIdeaStatus;
}

export class StageSuggestionDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: AiSuggestionKind, enumName: 'AiSuggestionKind' })
  kind: AiSuggestionKind;

  @ApiProperty({ description: 'Finished orders the run looked at' })
  finishedOrders: number;

  @ApiProperty({ type: [StageIdeaDto] })
  ideas: StageIdeaDto[];

  @ApiProperty()
  createdAt: Date;
}

export class StageSuggestionsDto {
  @ApiProperty({
    nullable: true,
    type: StageSuggestionDto,
    description: 'The latest run for this list; null if it never ran',
  })
  latest: StageSuggestionDto | null;

  @ApiProperty({ description: 'Finished orders a new run would look at' })
  finishedOrders: number;

  @ApiProperty({ description: "Whether today's runs are used up" })
  limitReached: boolean;
}

export class RunStageSuggestionsDto {
  @ApiProperty({
    required: false,
    enum: AI_SUPPORTED_LOCALES,
    description: 'Language for the ideas; English if left out',
  })
  @IsOptional()
  @IsIn(AI_SUPPORTED_LOCALES)
  locale?: AiLocale;
}

export class StageSuggestionRunDto extends StageSuggestionsDto {
  @ApiProperty({
    description: 'True when the AI gave no usable ideas; nothing changed',
  })
  failed: boolean;
}
