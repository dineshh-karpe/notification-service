import { Injectable } from '@nestjs/common';
import { Notification } from '@/model/notification/notification.model';
import { NotificationStatus } from '@/model/notification/notification-status.enum';

@Injectable()
export class NotificationStoreService {
  // In-memory storage (prototype) - would use Redis/DB in production
  private readonly notifications = new Map<string, Notification>();

  /**
   * Store a notification
   */
  save(notification: Notification): void {
    this.notifications.set(notification.id, notification);
  }

  /**
   * Get notification by ID
   */
  findById(id: string): Notification | undefined {
    return this.notifications.get(id);
  }

  /**
   * Update notification status
   */
  updateStatus(
    id: string,
    status: NotificationStatus,
    error?: string
  ): boolean {
    const notification = this.notifications.get(id);
    if (!notification) {
      return false;
    }

    notification.status = status;
    if (error) {
      notification.error = error;
    }
    if (status === NotificationStatus.SENT) {
      notification.sentAt = new Date();
    }

    this.notifications.set(id, notification);
    return true;
  }

  /**
   * Add an attempt record to notification
   */
  addAttempt(id: string, attempt: Notification['attempts'][0]): boolean {
    const notification = this.notifications.get(id);
    if (!notification) {
      return false;
    }

    notification.attempts.push(attempt);
    this.notifications.set(id, notification);
    return true;
  }

  /**
   * Get all notifications for a user (paginated)
   */
  findByUserId(
    userId: string,
    limit: number = 50,
    offset: number = 0
  ): Notification[] {
    const userNotifications = Array.from(this.notifications.values())
      .filter(n => n.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(offset, offset + limit);

    return userNotifications;
  }
}

