import { IsBoolean, IsObject, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';

export class UpdateUserPreferenceDto {
  @ApiProperty({
    description: 'Opt-out from all notifications',
    example: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  optOut?: boolean;

  @ApiProperty({
    description: 'Channel-specific preferences (partial updates allowed)',
    example: { email: true, sms: false, webhook: true },
    required: false,
  })
  @IsObject()
  @IsOptional()
  channels?: Partial<Record<NotificationChannel, boolean>>;
}

export class UserPreferenceResponseDto {
  @ApiProperty({ description: 'User ID', example: 'user123' })
  userId: string;

  @ApiProperty({ description: 'Opt-out status', example: false })
  optOut: boolean;

  @ApiProperty({
    description: 'Channel preferences',
    example: { email: true, sms: false, webhook: true },
  })
  channels: Record<NotificationChannel, boolean>;

  @ApiProperty({ description: 'Last updated timestamp' })
  updatedAt: Date;
}

