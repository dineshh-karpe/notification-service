import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { NotificationController } from '@/controller/notification.controller';
import { NotificationService } from '@/service/notification/notification.service';
import { TemplateService } from '@/service/notification/template.service';
import { RetryService } from '@/service/notification/retry.service';
import { UserPreferenceService } from '@/service/notification/user-preference.service';
import { NotificationStoreService } from '@/service/notification/notification-store.service';
import { EmailChannelService } from '@/service/notification/channels/email-channel.service';
import { WebhookChannelService } from '@/service/notification/channels/webhook-channel.service';
import { ChannelFactoryService } from '@/service/notification/channels/channel-factory.service';
import { RateLimitMiddleware } from '@/middleware/rate-limit.middleware';

@Module({
  controllers: [NotificationController],
  providers: [
    NotificationService,
    TemplateService,
    RetryService,
    UserPreferenceService,
    NotificationStoreService,
    EmailChannelService,
    WebhookChannelService,
    ChannelFactoryService,
    RateLimitMiddleware,
  ],
  exports: [NotificationService, UserPreferenceService],
})
export class NotificationModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply rate limiting to notification endpoints
    consumer
      .apply(RateLimitMiddleware)
      .forRoutes(NotificationController);
  }
}

