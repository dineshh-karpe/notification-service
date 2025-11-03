import { Injectable } from '@nestjs/common';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';
import { INotificationChannel, ChannelSendResult } from '@/model/notification/notification-channel.interface';
import { LoggerService } from '@/logger/logger.service';

@Injectable()
export class EmailChannelService implements INotificationChannel {
  readonly channel = NotificationChannel.EMAIL;
  
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext('EmailChannelService');
  }

  async send(
    content: string,
    recipient: string,
    options?: Record<string, any>
  ): Promise<ChannelSendResult> {
    const startTime = Date.now();
    
    try {
      // Simulate email sending delay
      await this.simulateNetworkDelay();
      
      // For prototype: log to console instead of actually sending
      this.logger.debug('Email notification details', undefined, {
        recipient,
        subject: options?.subject || 'Notification',
        bodyLength: content.length,
      });
      
      const responseTime = Date.now() - startTime;
      
      return {
        success: true,
        responseTime,
        externalId: `email-${Date.now()}`,
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        responseTime,
      };
    }
  }

  private async simulateNetworkDelay(): Promise<void> {
    // Simulate network latency (10-50ms)
    const delay = Math.floor(Math.random() * 40) + 10;
    return new Promise(resolve => setTimeout(resolve, delay));
  }
}

