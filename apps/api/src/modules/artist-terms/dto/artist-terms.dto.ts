import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsObject,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { TERMS_LIMITS } from '@/modules/artist-terms/artist-terms.constants';

export class TermsSectionDto {
  @ApiProperty({ description: 'Stable id, kept across versions to compare' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(TERMS_LIMITS.sectionId)
  id!: string;

  @ApiProperty({ example: 'Payment' })
  @IsString()
  @MaxLength(TERMS_LIMITS.title)
  title!: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Tiptap/ProseMirror JSON document',
  })
  @IsObject()
  body!: Record<string, unknown>;

  @ApiProperty({ description: 'Switched-off sections are kept but not shown' })
  @IsBoolean()
  enabled!: boolean;
}

export class SaveTermsDraftDto {
  @ApiProperty({ type: [TermsSectionDto] })
  @IsArray()
  @ArrayMaxSize(TERMS_LIMITS.sections)
  @ValidateNested({ each: true })
  @Type(() => TermsSectionDto)
  sections!: TermsSectionDto[];
}

export class TermsVersionSummaryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  number!: number;

  @ApiProperty()
  publishedAt!: string;

  @ApiProperty({ description: 'Orders that accepted this version' })
  orders!: number;
}

export class TermsDraftDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ description: 'The number it gets when published' })
  number!: number;

  @ApiProperty({ type: [TermsSectionDto] })
  sections!: TermsSectionDto[];

  @ApiProperty()
  updatedAt!: string;
}

export class TermsLiveDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  number!: number;

  @ApiProperty({ type: [TermsSectionDto] })
  sections!: TermsSectionDto[];

  @ApiProperty()
  publishedAt!: string;
}

export class TermsEditorDto {
  @ApiProperty({ nullable: true, type: String })
  commissionTypeId!: string | null;

  @ApiProperty({
    description:
      'False when a type has no terms of its own and uses the all-types terms',
  })
  ownTerms!: boolean;

  @ApiProperty({ type: TermsDraftDto, nullable: true })
  draft!: TermsDraftDto | null;

  @ApiProperty({ type: TermsLiveDto, nullable: true })
  live!: TermsLiveDto | null;

  @ApiProperty({
    type: [TermsVersionSummaryDto],
    description: 'Published versions, newest first',
  })
  versions!: TermsVersionSummaryDto[];
}

export class TermsScopeDto {
  @ApiProperty({ nullable: true, type: String })
  commissionTypeId!: string | null;

  @ApiProperty({ nullable: true, type: Number })
  liveNumber!: number | null;

  @ApiProperty()
  hasDraft!: boolean;
}

export class TermsVersionDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  number!: number;

  @ApiProperty({ nullable: true, type: String })
  publishedAt!: string | null;

  @ApiProperty({
    type: [TermsSectionDto],
    description: 'Clients get only the sections that are on',
  })
  sections!: TermsSectionDto[];

  @ApiProperty()
  artistName!: string;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'When a newer version of the same terms was published',
  })
  replacedAt!: string | null;
}

export class CurrentTermsDto {
  @ApiProperty({
    type: TermsVersionDto,
    nullable: true,
    description: 'Null when the artist has no published terms',
  })
  version!: TermsVersionDto | null;
}
