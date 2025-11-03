import { NotificationStatus } from './notification-status.enum';
import { NotificationChannel } from './notification-channel.enum';

export interface NotificationAttempt {
  attempt: number;
  timestamp: Date;
  status: 'success' | 'failure';
  error?: string;
  responseTime?: number;
}

export interface Notification {
  id: string;
  userId: string;
  channel: NotificationChannel;
  template: string;
  variables: Record<string, any>;
  status: NotificationStatus;
  attempts: NotificationAttempt[];
  createdAt: Date;
  sentAt?: Date;
  error?: string;
}

