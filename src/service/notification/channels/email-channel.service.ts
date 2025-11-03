import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';
import { INotificationChannel, ChannelSendResult } from '@/model/notification/notification-channel.interface';

@Injectable()
export class EmailChannelService implements INotificationChannel {
  readonly channel = NotificationChannel.EMAIL;
  private readonly logger = new Logger(EmailChannelService.name);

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
      this.logger.log(`[EMAIL] To: ${recipient}`);
      this.logger.log(`[EMAIL] Subject: ${options?.subject || 'Notification'}`);
      this.logger.log(`[EMAIL] Body: ${content}`);
      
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

