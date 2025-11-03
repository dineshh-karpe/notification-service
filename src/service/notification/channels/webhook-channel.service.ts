import { Injectable, Inject } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';
import { INotificationChannel, ChannelSendResult } from '@/model/notification/notification-channel.interface';
import { LoggerService } from '@/logger/logger.service';
import appConfig from '@/config/app.config';

@Injectable()
export class WebhookChannelService implements INotificationChannel {
  readonly channel = NotificationChannel.WEBHOOK;
  
  constructor(
    private readonly logger: LoggerService,
    @Inject(appConfig.KEY)
    private readonly config: ConfigType<typeof appConfig>,
  ) {
    this.logger.setContext('WebhookChannelService');
  }

  /**
   * Check if URL is a Slack webhook
   */
  private isSlackWebhook(url: string, options?: Record<string, any>): boolean {
    // Explicit flag
    if (options?.slack === true) {
      return true;
    }
    
    // Auto-detect by URL pattern
    const urlLower = url.toLowerCase();
    return urlLower.includes('slack.com') || 
           urlLower.includes('hooks.slack.com') ||
           urlLower.startsWith('https://hooks.slack.com/');
  }

  /**
   * Format payload for Slack webhook
   */
  private formatSlackPayload(content: string, options?: Record<string, any>): any {
    // If Slack Block Kit is provided, use it
    if (options?.slackBlocks && Array.isArray(options.slackBlocks)) {
      return {
        blocks: options.slackBlocks,
        text: content, // Fallback text for notifications
      };
    }

    // If Slack attachments are provided, use them
    if (options?.slackAttachments && Array.isArray(options.slackAttachments)) {
      return {
        attachments: options.slackAttachments,
        text: content,
      };
    }

    // Default Slack message format
    const payload: any = {
      text: content,
    };

    // Optional Slack-specific fields
    if (options?.slackUsername) {
      payload.username = options.slackUsername;
    }

    if (options?.slackIconEmoji) {
      payload.icon_emoji = options.slackIconEmoji;
    } else if (!options?.slackIconUrl) {
      // Default emoji if no icon provided
      payload.icon_emoji = ':bell:';
    }

    if (options?.slackIconUrl) {
      payload.icon_url = options.slackIconUrl;
      // Remove icon_emoji if icon_url is provided
      delete payload.icon_emoji;
    }

    if (options?.slackChannel) {
      payload.channel = options.slackChannel;
    }

    // Merge any additional Slack-specific fields from slackPayload
    if (options?.slackPayload && typeof options.slackPayload === 'object') {
      Object.assign(payload, options.slackPayload);
    }

    return payload;
  }

  /**
   * Get webhook URL - prioritize provided URL, fallback to env Slack webhook
   */
  private getWebhookUrl(recipient: string, options?: Record<string, any>): string | null {
    // Use provided URL first
    if (recipient) {
      return recipient;
    }

    if (options?.url) {
      return options.url;
    }

    // Fallback to Slack webhook from environment if this is a Slack notification
    if (options?.slack === true && this.config.slackWebhookUrl) {
      this.logger.debug('Using Slack webhook from environment variable');
      return this.config.slackWebhookUrl;
    }

    return null;
  }

  async send(
    content: string,
    recipient: string,
    options?: Record<string, any>
  ): Promise<ChannelSendResult> {
    const startTime = Date.now();
    const url = this.getWebhookUrl(recipient, options);
    
    if (!url) {
      return {
        success: false,
        error: 'Webhook URL is required (provide url in channelOptions or set SLACK_WEBHOOK_URL env var for Slack)',
        responseTime: Date.now() - startTime,
      };
    }

    try {
      // Validate URL
      new URL(url);
      
      // Check if this is a Slack webhook
      const isSlack = this.isSlackWebhook(url, options);
      
      // Format payload based on webhook type
      let payload: any;
      
      if (isSlack) {
        payload = this.formatSlackPayload(content, options);
        this.logger.debug('Sending Slack webhook', undefined, {
          url: url.replace(/\/[^/]+\/[^/]+\/[^/]+$/, '/***/***/***'), // Mask webhook URL in logs
          hasBlocks: !!options?.slackBlocks,
          hasAttachments: !!options?.slackAttachments,
        });
      } else {
        // Generic webhook format
        payload = {
          content,
          timestamp: new Date().toISOString(),
          ...options?.payload,
        };
      }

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
        
        // Slack-specific error handling
        if (isSlack && errorText) {
          this.logger.error(
            `Slack webhook failed: ${errorText}`,
            undefined,
            undefined,
            { url: url.replace(/\/[^/]+\/[^/]+\/[^/]+$/, '/***/***/***'), status: response.status }
          );
        }
        
        return {
          success: false,
          error: `HTTP ${response.status}: ${errorText}`,
          responseTime,
        };
      }

      // Slack returns "ok" text on success
      const responseText = await response.text().catch(() => '');
      const successMessage = isSlack ? 'Slack webhook sent successfully' : 'Webhook sent successfully';

      this.logger.debug(successMessage, undefined, {
        url: url.replace(/\/[^/]+\/[^/]+\/[^/]+$/, '/***/***/***'),
        responseTime,
        status: response.status,
        slackResponse: isSlack ? responseText : undefined,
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
        { url: url.replace(/\/[^/]+\/[^/]+\/[^/]+$/, '/***/***/***'), responseTime }
      );
      
      return {
        success: false,
        error: errorMessage,
        responseTime,
      };
    }
  }
}

