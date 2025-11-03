import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';
import { INotificationChannel } from '@/model/notification/notification-channel.interface';
import { EmailChannelService } from './email-channel.service';
import { WebhookChannelService } from './webhook-channel.service';

@Injectable()
export class ChannelFactoryService {
  constructor(
    private readonly emailChannel: EmailChannelService,
    private readonly webhookChannel: WebhookChannelService,
  ) {}

  getChannel(channel: NotificationChannel): INotificationChannel {
    switch (channel) {
      case NotificationChannel.EMAIL:
        return this.emailChannel;
      case NotificationChannel.WEBHOOK:
        return this.webhookChannel;
      default:
        throw new NotFoundException(`Channel ${channel} is not implemented`);
    }
  }

  getAvailableChannels(): NotificationChannel[] {
    return [NotificationChannel.EMAIL, NotificationChannel.WEBHOOK];
  }
}

