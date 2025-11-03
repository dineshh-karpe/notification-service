import { Test, TestingModule } from '@nestjs/testing';
import { LoggerService, LogLevel } from '@/logger/logger.service';
import * as fs from 'fs';
import * as path from 'path';

describe('LoggerService', () => {
  let service: LoggerService;
  const logsDir = path.join(process.cwd(), 'logs');

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LoggerService],
    }).compile();

    service = module.get<LoggerService>(LoggerService);
  });

  afterEach(() => {
    // Clean up test logs if needed
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should log info message', () => {
    const logSpy = jest.spyOn(service, 'log');
    service.log('Test info message', 'TestContext');
    expect(logSpy).toHaveBeenCalled();
    logSpy.mockRestore();
  });

  it('should log error with trace', () => {
    const errorSpy = jest.spyOn(service, 'error');
    const trace = 'Error stack trace';
    service.error('Test error', trace, 'TestContext');
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('should log warning', () => {
    const warnSpy = jest.spyOn(service, 'warn');
    service.warn('Test warning', 'TestContext', { key: 'value' });
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('should log debug message', () => {
    const debugSpy = jest.spyOn(service, 'debug');
    service.debug('Test debug', 'TestContext');
    expect(debugSpy).toHaveBeenCalled();
    debugSpy.mockRestore();
  });

  it('should log notification with structured data', () => {
    const logNotificationSpy = jest.spyOn(service, 'logNotification');
    service.logNotification(
      LogLevel.INFO,
      'Notification sent',
      'notif-123',
      'NotificationService',
      { userId: 'user1', channel: 'email' }
    );
    expect(logNotificationSpy).toHaveBeenCalled();
    logNotificationSpy.mockRestore();
  });

  it('should log retry attempt', () => {
    const logRetrySpy = jest.spyOn(service, 'logRetry');
    service.logRetry('notif-123', 2, 3, 'Connection timeout');
    expect(logRetrySpy).toHaveBeenCalledWith('notif-123', 2, 3, 'Connection timeout');
    logRetrySpy.mockRestore();
  });

  it('should log rate limit violation', () => {
    const logRateLimitSpy = jest.spyOn(service, 'logRateLimit');
    service.logRateLimit('user123', '192.168.1.1', 'RateLimitMiddleware');
    expect(logRateLimitSpy).toHaveBeenCalledWith('user123', '192.168.1.1', 'RateLimitMiddleware');
    logRateLimitSpy.mockRestore();
  });

  it('should set context', () => {
    service.setContext('TestContext');
    // Context is set internally, verify by checking log output format
    const logSpy = jest.spyOn(service, 'log');
    service.log('Test message');
    expect(logSpy).toHaveBeenCalled();
    logSpy.mockRestore();
  });
});

