import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import { format, createLogger, transports, Logger as WinstonLogger } from 'winston';

export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug',
}

export interface LogContext {
  [key: string]: any;
}

@Injectable()
export class LoggerService implements NestLoggerService {
  private readonly logger: WinstonLogger;
  private context?: string;

  constructor() {
    const logFormat = format.combine(
      format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
      format.errors({ stack: true }),
      format.json(),
    );

    const consoleFormat = format.combine(
      format.colorize(),
      format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
      format.printf(({ timestamp, level, message, context, correlationId, ...meta }) => {
        let log = `${timestamp} [${level}]`;
        
        if (context) {
          log += ` [${context}]`;
        }
        
        if (correlationId) {
          log += ` [${correlationId}]`;
        }
        
        log += ` ${message}`;
        
        if (Object.keys(meta).length > 0) {
          log += ` ${JSON.stringify(meta)}`;
        }
        
        return log;
      }),
    );

    this.logger = createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: logFormat,
      transports: [
        // Console transport with colored output for development
        new transports.Console({
          format: consoleFormat,
        }),
        // File transport for errors
        new transports.File({
          filename: 'logs/error.log',
          level: 'error',
          format: logFormat,
        }),
        // File transport for all logs
        new transports.File({
          filename: 'logs/combined.log',
          format: logFormat,
        }),
      ],
    });
  }

  setContext(context: string): void {
    this.context = context;
  }

  log(message: string, context?: string, meta?: LogContext): void {
    this.logger.info(message, {
      context: context || this.context,
      ...this.extractMetadata(meta),
    });
  }

  error(message: string, trace?: string, context?: string, meta?: LogContext): void {
    this.logger.error(message, {
      trace,
      context: context || this.context,
      ...this.extractMetadata(meta),
    });
  }

  warn(message: string, context?: string, meta?: LogContext): void {
    this.logger.warn(message, {
      context: context || this.context,
      ...this.extractMetadata(meta),
    });
  }

  debug(message: string, context?: string, meta?: LogContext): void {
    this.logger.debug(message, {
      context: context || this.context,
      ...this.extractMetadata(meta),
    });
  }

  verbose(message: string, context?: string, meta?: LogContext): void {
    this.logger.verbose(message, {
      context: context || this.context,
      ...this.extractMetadata(meta),
    });
  }

  /**
   * Log notification event with structured data
   */
  logNotification(
    level: LogLevel,
    message: string,
    notificationId: string,
    context?: string,
    meta?: LogContext,
  ): void {
    const logData = {
      ...(notificationId && { notificationId }),
      ...this.extractMetadata(meta),
    };

    switch (level) {
      case LogLevel.ERROR:
        this.error(message, undefined, context, logData);
        break;
      case LogLevel.WARN:
        this.warn(message, context, logData);
        break;
      case LogLevel.INFO:
        this.log(message, context, logData);
        break;
      case LogLevel.DEBUG:
        this.debug(message, context, logData);
        break;
    }
  }

  /**
   * Log retry attempt
   */
  logRetry(
    notificationId: string,
    attempt: number,
    maxAttempts: number,
    error?: string,
  ): void {
    this.warn(
      `Retry attempt ${attempt}/${maxAttempts} for notification ${notificationId}`,
      'RetryService',
      {
        notificationId,
        attempt,
        maxAttempts,
        error,
      },
    );
  }

  /**
   * Log rate limit violation
   */
  logRateLimit(userId: string, ip: string, context?: string): void {
    this.warn(
      `Rate limit exceeded for user ${userId}`,
      context,
      {
        userId,
        ip,
        event: 'rate_limit_exceeded',
      },
    );
  }

  /**
   * Extract correlation ID and other metadata from context
   */
  private extractMetadata(meta?: LogContext): LogContext {
    if (!meta) {
      return {};
    }

    // Extract correlation ID if available (set by middleware)
    const correlationId = meta.correlationId || 
      (global as any).requestId || 
      (global as any).correlationId;

    return {
      ...meta,
      ...(correlationId && { correlationId }),
    };
  }
}

