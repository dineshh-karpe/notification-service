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

  it('should return health status successfully', async () => {
    await controller.check(mockResponse as Response);

    expect(mockResponse.status).toHaveBeenCalledWith(200);
    expect(mockResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'ok',
        timestamp: expect.any(String),
        uptime: expect.any(Number),
        server: expect.objectContaining({
          status: 'running',
          responseTime: expect.any(Number),
          memory: expect.objectContaining({
            used: expect.any(Number),
            free: expect.any(Number),
            total: expect.any(Number),
          }),
          platform: expect.any(String),
          nodeVersion: expect.any(String),
        }),
      })
    );
  });
});
