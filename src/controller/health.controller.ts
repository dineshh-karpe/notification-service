import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Response } from 'express';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Get server health status' })
  @ApiResponse({
    status: 200,
    description: 'Server is running and healthy',
    schema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          example: 'ok',
          description: 'Server health status'
        },
        timestamp: {
          type: 'string',
          example: '2025-09-05T16:54:14.000Z',
          description: 'Current timestamp'
        },
        uptime: {
          type: 'number',
          example: 123.456,
          description: 'Server uptime in seconds'
        },
        server: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              example: 'running',
              description: 'Server status'
            },
            responseTime: {
              type: 'number',
              example: 5,
              description: 'Response time in milliseconds'
            },
            memory: {
              type: 'object',
              properties: {
                used: {
                  type: 'number',
                  example: 45678912,
                  description: 'Used memory in bytes'
                },
                free: {
                  type: 'number',
                  example: 123456789,
                  description: 'Free memory in bytes'
                },
                total: {
                  type: 'number',
                  example: 169135701,
                  description: 'Total memory in bytes'
                }
              }
            },
            platform: {
              type: 'string',
              example: 'linux',
              description: 'Operating system platform'
            },
            nodeVersion: {
              type: 'string',
              example: 'v18.17.0',
              description: 'Node.js version'
            }
          }
        }
      }
    }
  })
  @ApiResponse({
    status: 503,
    description: 'Server is unhealthy or not responding',
    schema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          example: 'error',
          description: 'Server health status'
        },
        timestamp: {
          type: 'string',
          example: '2025-09-05T16:54:14.000Z',
          description: 'Current timestamp'
        },
        uptime: {
          type: 'number',
          example: 123.456,
          description: 'Server uptime in seconds'
        },
        error: {
          type: 'string',
          example: 'Server health check failed',
          description: 'Error message'
        }
      }
    }
  })
  async check(@Res() res: Response) {
    const startTime = Date.now();
    
    try {
      // Basic server health check
      const responseTime = Date.now() - startTime;
      const memoryUsage = process.memoryUsage();
      
      const response = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        server: {
          status: 'running',
          responseTime,
          memory: {
            used: memoryUsage.heapUsed,
            free: memoryUsage.heapTotal - memoryUsage.heapUsed,
            total: memoryUsage.heapTotal
          },
          platform: process.platform,
          nodeVersion: process.version
        }
      };

      return res.status(HttpStatus.OK).json(response);

    } catch (error) {
      const response = {
        status: 'error',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        error: 'Server health check failed',
        message: error.message
      };

      return res.status(HttpStatus.SERVICE_UNAVAILABLE).json(response);
    }
  }
}
