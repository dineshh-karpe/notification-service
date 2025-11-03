import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { NotificationChannel } from '../../src/model/notification/notification-channel.enum';

describe('NotificationController (e2e)', () => {
  let app: INestApplication;
  let notificationId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/v1/notifications', () => {
    it('should send an email notification', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/notifications')
        .send({
          userId: 'test-user-1',
          channel: NotificationChannel.EMAIL,
          template: 'Hello {{name}}, welcome to our service!',
          variables: { name: 'John Doe' },
        })
        .expect(202);

      expect(response.body).toHaveProperty('id');
      expect(response.body.status).toBe('pending');
      expect(response.body.channel).toBe(NotificationChannel.EMAIL);
      notificationId = response.body.id;
    });

    it('should send a webhook notification', async () => {
      // Using httpbin.org for testing webhooks
      const response = await request(app.getHttpServer())
        .post('/api/v1/notifications')
        .send({
          userId: 'test-user-2',
          channel: NotificationChannel.WEBHOOK,
          template: 'Order {{orderId}} has been shipped',
          variables: { orderId: 'ORD-12345' },
          channelOptions: {
            url: 'https://httpbin.org/post',
          },
        })
        .expect(202);

      expect(response.body).toHaveProperty('id');
      expect(response.body.channel).toBe(NotificationChannel.WEBHOOK);
    });

    it('should reject notification with missing variables', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/notifications')
        .send({
          userId: 'test-user-3',
          channel: NotificationChannel.EMAIL,
          template: 'Hello {{name}}, your order {{orderId}} is ready!',
          variables: { name: 'John' }, // Missing orderId
        })
        .expect(400);
    });

    it('should reject invalid channel', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/notifications')
        .send({
          userId: 'test-user-4',
          channel: 'invalid-channel',
          template: 'Hello {{name}}',
          variables: { name: 'John' },
        })
        .expect(400);
    });

    it('should reject empty template', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/notifications')
        .send({
          userId: 'test-user-5',
          channel: NotificationChannel.EMAIL,
          template: '',
          variables: {},
        })
        .expect(400);
    });
  });

  describe('GET /api/v1/notifications/:id', () => {
    it('should get notification status', async () => {
      // Wait a bit for async processing
      await new Promise(resolve => setTimeout(resolve, 1000));

      const response = await request(app.getHttpServer())
        .get(`/api/v1/notifications/${notificationId}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', notificationId);
      expect(response.body).toHaveProperty('status');
      expect(['pending', 'processing', 'sent', 'failed', 'retrying']).toContain(
        response.body.status
      );
    });

    it('should return 404 for non-existent notification', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/notifications/non-existent-id')
        .expect(404);
    });
  });

  describe('GET /api/v1/notifications/preferences/:userId', () => {
    it('should get default user preferences', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/notifications/preferences/new-user')
        .expect(200);

      expect(response.body.userId).toBe('new-user');
      expect(response.body.optOut).toBe(false);
      expect(response.body.channels).toBeDefined();
    });
  });

  describe('PUT /api/v1/notifications/preferences/:userId', () => {
    it('should update user preferences to opt out', async () => {
      const response = await request(app.getHttpServer())
        .put('/api/v1/notifications/preferences/test-user-6')
        .send({ optOut: true })
        .expect(200);

      expect(response.body.optOut).toBe(true);
    });

    it('should update channel preferences', async () => {
      const response = await request(app.getHttpServer())
        .put('/api/v1/notifications/preferences/test-user-7')
        .send({
          channels: {
            [NotificationChannel.EMAIL]: false,
            [NotificationChannel.WEBHOOK]: true,
          },
        })
        .expect(200);

      expect(response.body.channels[NotificationChannel.EMAIL]).toBe(false);
      expect(response.body.channels[NotificationChannel.WEBHOOK]).toBe(true);
    });

    it('should reject notification when user opted out', async () => {
      // Opt out user
      await request(app.getHttpServer())
        .put('/api/v1/notifications/preferences/test-user-8')
        .send({ optOut: true })
        .expect(200);

      // Try to send notification - should fail
      await request(app.getHttpServer())
        .post('/api/v1/notifications')
        .send({
          userId: 'test-user-8',
          channel: NotificationChannel.EMAIL,
          template: 'Hello {{name}}',
          variables: { name: 'John' },
        })
        .expect(400);
    });
  });
});

