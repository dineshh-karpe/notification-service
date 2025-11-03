import { ApiProperty } from '@nestjs/swagger';
import { NotificationStatus } from '@/model/notification/notification-status.enum';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';

export class NotificationResponseDto {
  @ApiProperty({ description: 'Notification ID', example: 'notif-12345' })
  id: string;

  @ApiProperty({ description: 'User ID', example: 'user123' })
  userId: string;

  @ApiProperty({ description: 'Channel', enum: NotificationChannel })
  channel: NotificationChannel;

  @ApiProperty({ description: 'Current status', enum: NotificationStatus })
  status: NotificationStatus;

  @ApiProperty({ description: 'Created timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Sent timestamp (if sent)', required: false })
  sentAt?: Date;

  @ApiProperty({ description: 'Error message (if failed)', required: false })
  error?: string;

  @ApiProperty({ description: 'Number of attempts made' })
  attempts: number;
}

