import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { FOLLOW_STATUSES } from '@/modules/commission-followers/commission-followers.constants';

export class SubscribeCommissionFollowerDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  artistId: string;

  @ApiProperty()
  @IsEmail()
  email: string;
}

export class FollowMeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  artistId: string;
}

export class FollowResultDto {
  @ApiProperty({ enum: FOLLOW_STATUSES })
  status: (typeof FOLLOW_STATUSES)[number];

  @ApiProperty()
  email: string;
}

export class MyFollowDto {
  @ApiProperty({ description: 'The signed-in account email' })
  email: string;

  @ApiProperty()
  following: boolean;
}

export class UnsubscribeInfoDto {
  @ApiProperty()
  artistName: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ description: 'False once this address has unsubscribed' })
  following: boolean;
}

export class CommissionFollowerDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  createdAt: string;
}
