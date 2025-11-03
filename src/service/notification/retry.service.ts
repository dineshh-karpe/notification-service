import { Injectable } from '@nestjs/common';

export interface RetryConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

export interface RetryResult<T> {
  success: boolean;
  result?: T;
  error?: string;
  attempts: number;
  lastError?: string;
}

@Injectable()
export class RetryService {
  /**
   * Execute a function with retry logic using exponential backoff
   */
  async executeWithRetry<T>(
    fn: () => Promise<T>,
    config: Partial<RetryConfig> = {}
  ): Promise<RetryResult<T>> {
    const {
      maxAttempts = 3,
      initialDelayMs = 100,
      maxDelayMs = 5000,
      backoffMultiplier = 2,
    } = config;

    let lastError: Error | undefined;
    let attempts = 0;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      attempts = attempt;
      
      try {
        const result = await fn();
        return {
          success: true,
          result,
          attempts,
        };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        // Don't retry on last attempt
        if (attempt === maxAttempts) {
          break;
        }

        // Calculate delay with exponential backoff
        const delay = Math.min(
          initialDelayMs * Math.pow(backoffMultiplier, attempt - 1),
          maxDelayMs
        );

        // Wait before retrying
        await this.sleep(delay);
      }
    }

    return {
      success: false,
      error: lastError?.message || 'Unknown error',
      lastError: lastError?.message,
      attempts,
    };
  }

  /**
   * Calculate delay for next retry attempt
   */
  calculateDelay(
    attempt: number,
    initialDelayMs: number = 100,
    maxDelayMs: number = 5000,
    backoffMultiplier: number = 2
  ): number {
    return Math.min(
      initialDelayMs * Math.pow(backoffMultiplier, attempt - 1),
      maxDelayMs
    );
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

