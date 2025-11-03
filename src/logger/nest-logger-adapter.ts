import { LoggerService as NestLoggerService } from '@nestjs/common';
import { LoggerService } from './logger.service';

/**
 * Adapter to use our custom LoggerService with NestJS
 */
export class NestLoggerAdapter implements NestLoggerService {
  constructor(private readonly logger: LoggerService) {}

  log(message: any, context?: string): void {
    this.logger.log(message, context);
  }

  error(message: any, trace?: string, context?: string): void {
    this.logger.error(message, trace, context);
  }

  warn(message: any, context?: string): void {
    this.logger.warn(message, context);
  }

  debug(message: any, context?: string): void {
    this.logger.debug(message, context);
  }

  verbose(message: any, context?: string): void {
    this.logger.verbose(message, context);
  }
}

