import { Injectable } from '@nestjs/common';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';
import {
  UpdateUserPreferenceDto,
  UserPreferenceResponseDto,
} from '@/common/dto/notification/user-preference.dto';
import { LoggerService } from '@/logger/logger.service';

export interface UserPreference {
  userId: string;
  optOut: boolean;
  channels: Record<NotificationChannel, boolean>;
  updatedAt: Date;
}

@Injectable()
export class UserPreferenceService {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext('UserPreferenceService');
  }
  
  // In-memory storage (prototype) - would use Redis/DB in production
  private readonly preferences = new Map<string, UserPreference>();

  /**
   * Get user preferences, creating default if not exists
   */
  getPreferences(userId: string): UserPreference {
    const existing = this.preferences.get(userId);
    
    if (existing) {
      return existing;
    }

    // Default preferences: all channels enabled, not opted out
    const defaultPrefs: UserPreference = {
      userId,
      optOut: false,
      channels: {
        [NotificationChannel.EMAIL]: true,
        [NotificationChannel.SMS]: true,
        [NotificationChannel.WEBHOOK]: true,
        [NotificationChannel.PUSH]: true,
      },
      updatedAt: new Date(),
    };

    this.preferences.set(userId, defaultPrefs);
    return defaultPrefs;
  }

  /**
   * Update user preferences
   */
  updatePreferences(
    userId: string,
    dto: UpdateUserPreferenceDto
  ): UserPreferenceResponseDto {
    const current = this.getPreferences(userId);
    
    const updated: UserPreference = {
      userId,
      optOut: dto.optOut !== undefined ? dto.optOut : current.optOut,
      channels: {
        ...current.channels,
        ...(dto.channels || {}),
      },
      updatedAt: new Date(),
    };

    this.preferences.set(userId, updated);
    this.logger.debug('User preferences updated', undefined, {
      userId,
      optOut: updated.optOut,
      channels: updated.channels,
    });

    return {
      userId: updated.userId,
      optOut: updated.optOut,
      channels: updated.channels,
      updatedAt: updated.updatedAt,
    };
  }

  /**
   * Check if user can receive notifications through a specific channel
   */
  canReceiveNotification(userId: string, channel: NotificationChannel): boolean {
    const prefs = this.getPreferences(userId);
    
    // User has opted out
    if (prefs.optOut) {
      return false;
    }

    // Check channel-specific preference
    return prefs.channels[channel] === true;
  }

  /**
   * Opt user out of all notifications
   */
  optOut(userId: string): void {
    this.updatePreferences(userId, { optOut: true });
  }

  /**
   * Opt user in to all notifications
   */
  optIn(userId: string): void {
    this.updatePreferences(userId, { optOut: false });
  }
}

