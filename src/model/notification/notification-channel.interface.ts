import { NotificationChannel } from './notification-channel.enum';

export interface ChannelSendResult {
  success: boolean;
  error?: string;
  responseTime?: number;
  externalId?: string;
}

export interface INotificationChannel {
  readonly channel: NotificationChannel;
  
  /**
   * Send notification through this channel
   * @param content - Rendered content
   * @param recipient - Recipient identifier (email, phone, URL, etc.)
   * @param options - Channel-specific options
   * @returns Result of sending attempt
   */
  send(
    content: string,
    recipient: string,
    options?: Record<string, any>
  ): Promise<ChannelSendResult>;
}

