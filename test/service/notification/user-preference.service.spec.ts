import { Test, TestingModule } from '@nestjs/testing';
import { UserPreferenceService } from '@/service/notification/user-preference.service';
import { NotificationChannel } from '@/model/notification/notification-channel.enum';
import { LoggerService } from '@/logger/logger.service';

describe('UserPreferenceService', () => {
  let service: UserPreferenceService;
  let loggerService: LoggerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserPreferenceService,
        LoggerService,
      ],
    }).compile();

    service = module.get<UserPreferenceService>(UserPreferenceService);
    loggerService = module.get<LoggerService>(LoggerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getPreferences', () => {
    it('should return default preferences for new user', () => {
      const prefs = service.getPreferences('user1');
      expect(prefs.userId).toBe('user1');
      expect(prefs.optOut).toBe(false);
      expect(prefs.channels[NotificationChannel.EMAIL]).toBe(true);
      expect(prefs.channels[NotificationChannel.WEBHOOK]).toBe(true);
    });

    it('should return existing preferences', () => {
      service.updatePreferences('user2', { optOut: true });
      const prefs = service.getPreferences('user2');
      expect(prefs.optOut).toBe(true);
    });
  });

  describe('updatePreferences', () => {
    it('should update opt-out status', () => {
      const result = service.updatePreferences('user3', { optOut: true });
      expect(result.optOut).toBe(true);
    });

    it('should update channel preferences', () => {
      const result = service.updatePreferences('user4', {
        channels: { [NotificationChannel.EMAIL]: false },
      });
      expect(result.channels[NotificationChannel.EMAIL]).toBe(false);
      expect(result.channels[NotificationChannel.WEBHOOK]).toBe(true);
    });

    it('should preserve existing preferences when partially updating', () => {
      service.updatePreferences('user5', { optOut: true });
      const result = service.updatePreferences('user5', {
        channels: { [NotificationChannel.SMS]: false },
      });
      expect(result.optOut).toBe(true);
      expect(result.channels[NotificationChannel.SMS]).toBe(false);
    });
  });

  describe('canReceiveNotification', () => {
    it('should return false when user opted out', () => {
      service.updatePreferences('user6', { optOut: true });
      const canReceive = service.canReceiveNotification('user6', NotificationChannel.EMAIL);
      expect(canReceive).toBe(false);
    });

    it('should return false when channel is disabled', () => {
      service.updatePreferences('user7', {
        channels: { [NotificationChannel.EMAIL]: false },
      });
      const canReceive = service.canReceiveNotification('user7', NotificationChannel.EMAIL);
      expect(canReceive).toBe(false);
    });

    it('should return true when user can receive', () => {
      const canReceive = service.canReceiveNotification('user8', NotificationChannel.EMAIL);
      expect(canReceive).toBe(true);
    });
  });

  describe('optOut and optIn', () => {
    it('should opt user out', () => {
      service.optOut('user9');
      const prefs = service.getPreferences('user9');
      expect(prefs.optOut).toBe(true);
    });

    it('should opt user in', () => {
      service.optOut('user10');
      service.optIn('user10');
      const prefs = service.getPreferences('user10');
      expect(prefs.optOut).toBe(false);
    });
  });
});

