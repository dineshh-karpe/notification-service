import { Test, TestingModule } from '@nestjs/testing';
import { RetryService } from '@/service/notification/retry.service';

describe('RetryService', () => {
  let service: RetryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RetryService],
    }).compile();

    service = module.get<RetryService>(RetryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('executeWithRetry', () => {
    it('should succeed on first attempt', async () => {
      const fn = jest.fn().mockResolvedValue('success');
      const result = await service.executeWithRetry(fn);
      
      expect(result.success).toBe(true);
      expect(result.result).toBe('success');
      expect(result.attempts).toBe(1);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should retry on failure and succeed', async () => {
      const fn = jest.fn()
        .mockRejectedValueOnce(new Error('Fail 1'))
        .mockRejectedValueOnce(new Error('Fail 2'))
        .mockResolvedValueOnce('success');
      
      const result = await service.executeWithRetry(fn, { maxAttempts: 3 });
      
      expect(result.success).toBe(true);
      expect(result.result).toBe('success');
      expect(result.attempts).toBe(3);
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should fail after max attempts', async () => {
      const error = new Error('Always fails');
      const fn = jest.fn().mockRejectedValue(error);
      
      const result = await service.executeWithRetry(fn, { maxAttempts: 2 });
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Always fails');
      expect(result.attempts).toBe(2);
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('should respect maxAttempts configuration', async () => {
      const fn = jest.fn().mockRejectedValue(new Error('Fail'));
      
      const result = await service.executeWithRetry(fn, { maxAttempts: 1 });
      
      expect(result.success).toBe(false);
      expect(result.attempts).toBe(1);
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('calculateDelay', () => {
    it('should calculate exponential backoff delay', () => {
      const delay1 = service.calculateDelay(1, 100, 5000, 2);
      const delay2 = service.calculateDelay(2, 100, 5000, 2);
      const delay3 = service.calculateDelay(3, 100, 5000, 2);
      
      expect(delay1).toBe(100); // 100 * 2^0
      expect(delay2).toBe(200); // 100 * 2^1
      expect(delay3).toBe(400); // 100 * 2^2
    });

    it('should respect maxDelayMs', () => {
      const delay = service.calculateDelay(10, 100, 500, 2);
      expect(delay).toBe(500); // Capped at max
    });
  });
});

