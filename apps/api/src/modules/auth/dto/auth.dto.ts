import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { OnboardingStatus } from '@prisma/client';

export { OnboardingStatus };

export class GoogleLoginDto {
  @ApiProperty({
    description: 'Google OAuth 2.0 authorization code (auth-code popup flow)',
  })
  @IsString()
  @MinLength(1)
  code!: string;
}

/// The signed-in account's own view of itself. Deliberately carries no email
/// or other contact PII — nothing in this API hands out a person's contact
/// details, not even their own, since the frontend never needs them. Anything
/// describing *another* person uses PublicUserDto instead.
export class UserDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({
    description:
      "The account's display name — its own chosen name if set, otherwise the name from Google login.",
  })
  name!: string;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Global unique handle (e.g. "hatohui"), without the @',
  })
  handle!: string | null;

  @ApiProperty({ nullable: true, type: String })
  avatarUrl!: string | null;

  @ApiProperty({
    description:
      'Whether this account holds the admin role. Cosmetic only — admin routes enforce their own check and also require the admin key.',
  })
  isAdmin!: boolean;

  @ApiProperty({
    description:
      'Whether this account holds the artist role — can own commissions, openings and projects.',
  })
  isArtist!: boolean;

  @ApiProperty({ enum: OnboardingStatus })
  onboardingStatus!: OnboardingStatus;

  @ApiProperty({
    example: 'Asia/Ho_Chi_Minh',
    description: 'IANA timezone name this account is scheduled against',
  })
  timezone!: string;

  @ApiProperty({
    type: Number,
    isArray: true,
    example: [0, 7],
    description:
      "Days before a connection's birthday this account is emailed, where 0 is the day itself. Falls back to the app-wide default until the account sets its own; an empty array means birthday emails are off.",
  })
  birthdayReminderLeadDays!: number[];

  @ApiProperty({
    description:
      'Whether birthday reminder emails are sent at all. When false the lead-time settings are kept but nothing is queued.',
  })
  birthdayRemindersEnabled!: boolean;

  @ApiProperty({
    type: Number,
    example: 0,
    minimum: 0,
    maximum: 6,
    description:
      'Days before a birthday for the daily reminder, where 0 is the day itself. Derived from birthdayReminderLeadDays.',
  })
  birthdayReminderDaysBefore!: number;

  @ApiProperty({
    type: Number,
    example: 1,
    minimum: 0,
    maximum: 4,
    description:
      'Weeks before a birthday for the weekly reminder; 0 means no weekly reminder. Derived from birthdayReminderLeadDays.',
  })
  birthdayReminderWeeksBefore!: number;
}

export class EmailSignInRequestDto {
  @ApiProperty({
    required: false,
    example: 'mira@example.com',
    description: 'Email to send the link to. Give this or accessCode',
  })
  @ValidateIf((dto: EmailSignInRequestDto) => !dto.accessCode)
  @IsEmail()
  @MaxLength(320)
  email?: string;

  @ApiProperty({
    required: false,
    description:
      "Private order code; the link goes to that order's email, which is never returned",
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  accessCode?: string;

  @ApiProperty({
    required: false,
    description:
      'Path on the requesting site to open after signing in, e.g. /queue/abc',
  })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  redirectPath?: string;
}

export class EmailSignInVerifyDto {
  @ApiProperty({ description: 'Token from the emailed sign-in link' })
  @IsString()
  @MinLength(1)
  @MaxLength(256)
  token!: string;
}

export class EmailSignInResultDto {
  @ApiProperty({ type: () => UserDto })
  user!: UserDto;

  @ApiProperty({ description: 'Path to open now that the user is signed in' })
  redirectPath!: string;
}
