import { IsString, IsEnum, IsObject, IsOptional, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';

export class SendNotificationDto {
  @ApiProperty({
    description: 'User ID to send notification to',
    example: 'user123',
  })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({
    description: 'Notification channel',
    enum: NotificationChannel,
    example: NotificationChannel.EMAIL,
  })
  @IsEnum(NotificationChannel)
  channel: NotificationChannel;

  @ApiProperty({
    description: 'Template name or content with {{variable}} placeholders',
    example: 'Hello {{name}}, your order {{orderId}} is ready!',
  })
  @IsString()
  @IsNotEmpty()
  template: string;

  @ApiProperty({
    description: 'Variables to substitute in template',
    example: { name: 'John Doe', orderId: 'ORD-12345' },
    required: false,
  })
  @IsObject()
  @IsOptional()
  variables?: Record<string, any>;

  @ApiProperty({
    description: 'Additional channel-specific options (e.g., webhook URL)',
    example: { url: 'https://example.com/webhook' },
    required: false,
  })
  @IsObject()
  @IsOptional()
  channelOptions?: Record<string, any>;
}

