import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { NotificationStatus } from '@/model/notification/notification-status.enum';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';
import { Notification, NotificationAttempt } from '@/model/notification/notification.model';
import { SendNotificationDto } from '@/common/dto/notification/send-notification.dto';
import { NotificationResponseDto } from '@/common/dto/notification/notification-response.dto';
import { TemplateService } from '@/service/notification/template.service';
import { ChannelFactoryService } from '@/service/notification/channels/channel-factory.service';
import { RetryService } from '@/service/notification/retry.service';
import { UserPreferenceService } from '@/service/notification/user-preference.service';
import { NotificationStoreService } from '@/service/notification/notification-store.service';
import { INotificationChannel } from '@/model/notification/notification-channel.interface';
import { LoggerService, LogLevel } from '@/logger/logger.service';

@Injectable()
export class NotificationService {
  constructor(
    private readonly logger: LoggerService,
    private readonly templateService: TemplateService,
    private readonly channelFactory: ChannelFactoryService,
    private readonly retryService: RetryService,
    private readonly preferenceService: UserPreferenceService,
    private readonly notificationStore: NotificationStoreService,
  ) {
    this.logger.setContext('NotificationService');
  }

  /**
   * Send a notification
   */
  async sendNotification(dto: SendNotificationDto): Promise<NotificationResponseDto> {
    // Validate template variables
    if (!this.templateService.validateVariables(dto.template, dto.variables || {})) {
      const missing = this.templateService.extractVariables(dto.template);
      throw new BadRequestException(
        `Missing required variables: ${missing.filter(v => !dto.variables?.[v]).join(', ')}`
      );
    }

    // Check user preferences
    if (!this.preferenceService.canReceiveNotification(dto.userId, dto.channel)) {
      this.logger.logNotification(
        LogLevel.WARN,
        `User cannot receive ${dto.channel} notifications (opted out or channel disabled)`,
        '',
        undefined,
        { userId: dto.userId, channel: dto.channel }
      );
      throw new BadRequestException(
        `User ${dto.userId} has opted out or disabled ${dto.channel} channel`
      );
    }

    // Create notification record
    const notification: Notification = {
      id: uuidv4(),
      userId: dto.userId,
      channel: dto.channel,
      template: dto.template,
      variables: dto.variables || {},
      status: NotificationStatus.PENDING,
      attempts: [],
      createdAt: new Date(),
    };

    this.notificationStore.save(notification);

    this.logger.logNotification(
      LogLevel.INFO,
      'Notification created and queued for processing',
      notification.id,
      undefined,
      {
        userId: notification.userId,
        channel: notification.channel,
        status: notification.status,
      }
    );

    // Send asynchronously (fire-and-forget)
    this.sendAsync(notification, dto.channelOptions).catch(error => {
      this.logger.logNotification(
        LogLevel.ERROR,
        'Failed to send notification',
        notification.id,
        undefined,
        {
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
    });

    return this.toResponseDto(notification);
  }

  /**
   * Get notification status
   */
  getNotificationStatus(id: string): NotificationResponseDto {
    const notification = this.notificationStore.findById(id);
    
    if (!notification) {
      throw new NotFoundException(`Notification ${id} not found`);
    }

    return this.toResponseDto(notification);
  }

  /**
   * Send notification asynchronously with retries
   */
  private async sendAsync(
    notification: Notification,
    channelOptions?: Record<string, any>
  ): Promise<void> {
    // Update status to processing
    this.notificationStore.updateStatus(
      notification.id,
      NotificationStatus.PROCESSING
    );

    // Render template
    const renderedContent = this.templateService.render(
      notification.template,
      notification.variables
    );

    // Get channel provider
    const channelProvider = this.channelFactory.getChannel(notification.channel);

    // Get recipient identifier
    const recipient = this.getRecipient(notification, channelOptions);

    // Send with retry logic
    const maxAttempts = 3;
    let attempt = 0;
    let success = false;
    let lastError: string | undefined;

    while (attempt < maxAttempts && !success) {
      attempt++;
      
      // Update status to retrying if not first attempt
      if (attempt > 1) {
        this.notificationStore.updateStatus(
          notification.id,
          NotificationStatus.RETRYING
        );
      }

      const startTime = Date.now();
      
      try {
        const result = await channelProvider.send(renderedContent, recipient, channelOptions);
        
        const attemptRecord: NotificationAttempt = {
          attempt,
          timestamp: new Date(),
          status: result.success ? 'success' : 'failure',
          error: result.error,
          responseTime: result.responseTime,
        };

        this.notificationStore.addAttempt(notification.id, attemptRecord);

        if (result.success) {
          success = true;
          this.notificationStore.updateStatus(
            notification.id,
            NotificationStatus.SENT
          );
          this.logger.logNotification(
            LogLevel.INFO,
            'Notification sent successfully',
            notification.id,
            undefined,
            {
              attempt,
              responseTime: result.responseTime,
              channel: notification.channel,
            }
          );
        } else {
          lastError = result.error;
          this.logger.logRetry(notification.id, attempt, maxAttempts, result.error);
          // Calculate delay for next retry
          if (attempt < maxAttempts) {
            const delay = this.retryService.calculateDelay(attempt);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        lastError = errorMessage;
        
        const attemptRecord: NotificationAttempt = {
          attempt,
          timestamp: new Date(),
          status: 'failure',
          error: errorMessage,
          responseTime: Date.now() - startTime,
        };

        this.notificationStore.addAttempt(notification.id, attemptRecord);
        this.logger.logRetry(notification.id, attempt, maxAttempts, errorMessage);

        // Calculate delay for next retry
        if (attempt < maxAttempts) {
          const delay = this.retryService.calculateDelay(attempt);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    // Mark as failed if all attempts exhausted
    if (!success) {
      this.notificationStore.updateStatus(
        notification.id,
        NotificationStatus.FAILED,
        lastError
      );
      this.logger.logNotification(
        LogLevel.ERROR,
        `Notification failed after ${attempt} attempts`,
        notification.id,
        undefined,
        {
          attempts: attempt,
          maxAttempts,
          error: lastError,
          channel: notification.channel,
        }
      );
    }
  }

  /**
   * Get recipient identifier based on channel
   */
  private getRecipient(
    notification: Notification,
    channelOptions?: Record<string, any>
  ): string {
    switch (notification.channel) {
      case NotificationChannel.EMAIL:
        // In production, would get from user profile
        return channelOptions?.email || notification.variables?.email || 'user@example.com';
      
      case NotificationChannel.WEBHOOK:
        return channelOptions?.url || notification.variables?.webhookUrl || '';
      
      default:
        return notification.userId;
    }
  }

  /**
   * Convert notification to response DTO
   */
  private toResponseDto(notification: Notification): NotificationResponseDto {
    return {
      id: notification.id,
      userId: notification.userId,
      channel: notification.channel,
      status: notification.status,
      createdAt: notification.createdAt,
      sentAt: notification.sentAt,
      error: notification.error,
      attempts: notification.attempts.length,
    };
  }
}

