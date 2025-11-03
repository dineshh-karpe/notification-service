import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '@/controller/health.controller';
import { Response } from 'express';

describe('HealthController', () => {
  let controller: HealthController;
  let mockResponse: Partial<Response>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return health status with error when redis fails', async () => {
    await controller.check(mockResponse as Response);

    expect(mockResponse.status).toHaveBeenCalledWith(503);
    expect(mockResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'error',
        timestamp: expect.any(String),
        uptime: expect.any(Number),
        services: expect.objectContaining({
          database: expect.objectContaining({
            status: 'healthy',
            responseTime: expect.any(Number)
          }),
          redis: expect.objectContaining({
            status: 'unhealthy',
            error: 'Redis connection failed'
          })
        })
      })
    );
  });
});
