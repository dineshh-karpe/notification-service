import { Injectable } from '@nestjs/common';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';
import { INotificationChannel, ChannelSendResult } from '@/model/notification/notification-channel.interface';
import { LoggerService } from '@/logger/logger.service';

@Injectable()
export class WebhookChannelService implements INotificationChannel {
  readonly channel = NotificationChannel.WEBHOOK;
  
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext('WebhookChannelService');
  }

  async send(
    content: string,
    recipient: string,
    options?: Record<string, any>
  ): Promise<ChannelSendResult> {
    const startTime = Date.now();
    const url = recipient || options?.url;
    
    if (!url) {
      return {
        success: false,
        error: 'Webhook URL is required',
        responseTime: Date.now() - startTime,
      };
    }

    try {
      // Validate URL
      new URL(url); // Throws if invalid
      
      const payload = {
        content,
        timestamp: new Date().toISOString(),
        ...options?.payload,
      };

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const response = await fetch(url, {
        method: options?.method || 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Notification-Service/1.0',
          ...options?.headers,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeout);
      const responseTime = Date.now() - startTime;

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        return {
          success: false,
          error: `HTTP ${response.status}: ${errorText}`,
          responseTime,
        };
      }

      this.logger.debug('Webhook sent successfully', undefined, {
        url,
        responseTime,
        status: response.status,
      });
      
      return {
        success: true,
        responseTime,
        externalId: `webhook-${Date.now()}`,
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      if (error instanceof TypeError && error.message.includes('Invalid URL')) {
        this.logger.warn('Invalid webhook URL', undefined, { url });
        return {
          success: false,
          error: 'Invalid webhook URL',
          responseTime,
        };
      }

      this.logger.error(
        `Webhook failed to send: ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
        undefined,
        { url, responseTime }
      );
      
      return {
        success: false,
        error: errorMessage,
        responseTime,
      };
    }
  }
}

