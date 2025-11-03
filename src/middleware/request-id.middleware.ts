import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

/**
 * Middleware to add correlation/request ID to all requests
 * This ID can be used to trace requests across services
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Check if request ID is already present in headers
    const requestId = req.headers['x-request-id'] || 
                      req.headers['x-correlation-id'] || 
                      uuidv4();

    // Set in global context for logger
    (global as any).requestId = requestId;
    (global as any).correlationId = requestId;

    // Add to request object
    (req as any).requestId = requestId;
    (req as any).correlationId = requestId;

    // Add to response headers
    res.setHeader('X-Request-ID', requestId as string);

    next();
  }
}

