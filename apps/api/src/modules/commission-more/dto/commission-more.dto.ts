import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { MORE_REQUEST_MESSAGE_MAX } from '@/modules/commission-more/commission-more.constants';

export class RequestMorePiecesDto {
  @ApiProperty({
    required: false,
    maxLength: MORE_REQUEST_MESSAGE_MAX,
    description: 'How many pieces, what kind',
  })
  @IsOptional()
  @IsString()
  @MaxLength(MORE_REQUEST_MESSAGE_MAX)
  message?: string;
}

export class RequestMoreFromFormDto extends RequestMorePiecesDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  artistId!: string;

  @ApiProperty({
    required: false,
    description: 'The email the client used on the form, when not signed in',
  })
  @IsOptional()
  @IsEmail()
  clientEmail?: string;

  @ApiProperty({
    required: false,
    description: 'Profile the client confirmed as theirs on the form',
  })
  @IsOptional()
  @IsString()
  matchedProfileId?: string;
}

export class MoreRequestDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ nullable: true, type: String })
  message!: string | null;

  @ApiProperty({ nullable: true, type: String })
  handledAt!: string | null;

  @ApiProperty()
  createdAt!: string;
}

export class ClientMoreRequestDto {
  @ApiProperty({
    type: MoreRequestDto,
    nullable: true,
    description: 'The open request on this order; null when there is none',
  })
  request!: MoreRequestDto | null;
}

export class MoreRequestSentDto {
  @ApiProperty({
    description:
      'Always true, so the answer never shows whether an email has orders',
  })
  sent!: boolean;
}

export class UnconfirmedLimitDto {
  @ApiProperty({ description: 'Requests still waiting on the artist' })
  count!: number;

  @ApiProperty({ description: 'How many may wait at once' })
  limit!: number;

  @ApiProperty({ description: 'Whether an open request for more is waiting' })
  moreRequested!: boolean;
}

export class ArtistMoreRequestDto extends MoreRequestDto {
  @ApiProperty()
  commissionId!: string;

  @ApiProperty({ example: 'PLVANE' })
  publicCode!: string;
}
