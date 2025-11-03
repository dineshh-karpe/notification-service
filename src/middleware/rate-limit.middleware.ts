import { Injectable, NestMiddleware, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { LoggerService } from '@/logger/logger.service';

interface RateLimitStore {
  tokens: number;
  lastRefill: number;
}

/**
 * Simple token bucket rate limiter
 * 
 * Rate limit configuration:
 * - Tokens per window: number of requests allowed
 * - Window size: time window in milliseconds
 * - Refill rate: tokens added per millisecond
 */
@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly stores = new Map<string, RateLimitStore>();
  
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext('RateLimitMiddleware');
  }
  
  // Configuration: 100 requests per minute per user
  private readonly tokensPerWindow = 100;
  private readonly windowSizeMs = 60 * 1000; // 1 minute
  private readonly refillRate = this.tokensPerWindow / this.windowSizeMs;

  use(req: Request, res: Response, next: NextFunction) {
    const key = this.getKey(req);
    const now = Date.now();
    
    let store = this.stores.get(key);
    
    if (!store) {
      // Initialize with full tokens
      store = {
        tokens: this.tokensPerWindow,
        lastRefill: now,
      };
      this.stores.set(key, store);
    } else {
      // Refill tokens based on time passed
      const timePassed = now - store.lastRefill;
      const tokensToAdd = timePassed * this.refillRate;
      
      store.tokens = Math.min(
        this.tokensPerWindow,
        store.tokens + tokensToAdd
      );
      store.lastRefill = now;
    }

    // Check if request can proceed
    if (store.tokens >= 1) {
      store.tokens -= 1;
      res.setHeader('X-RateLimit-Limit', this.tokensPerWindow.toString());
      res.setHeader('X-RateLimit-Remaining', Math.floor(store.tokens).toString());
      res.setHeader('X-RateLimit-Reset', new Date(now + this.windowSizeMs).toISOString());
      next();
    } else {
      const retryAfter = Math.ceil((1 - store.tokens) / this.refillRate / 1000);
      res.setHeader('Retry-After', retryAfter.toString());
      
      // Log rate limit violation
      const userId = req.body?.userId || req.params?.userId || 'unknown';
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      this.logger.logRateLimit(userId, ip, 'RateLimitMiddleware');
      
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter,
        },
        HttpStatus.TOO_MANY_REQUESTS
      );
    }
  }

  /**
   * Generate rate limit key from request
   * Uses userId from body if available, otherwise IP address
   */
  private getKey(req: Request): string {
    // Try to use userId from body (for authenticated requests)
    const userId = req.body?.userId || req.params?.userId;
    if (userId) {
      return `user:${userId}`;
    }

    // Fallback to IP address
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    return `ip:${ip}`;
  }

  /**
   * Clean up old entries (called periodically)
   */
  cleanup(): void {
    const now = Date.now();
    const maxAge = this.windowSizeMs * 2; // Keep entries for 2x window size
    
    for (const [key, store] of this.stores.entries()) {
      if (now - store.lastRefill > maxAge && store.tokens >= this.tokensPerWindow) {
        this.stores.delete(key);
      }
    }
  }
}

