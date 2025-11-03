import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { LoggerService } from './logger/logger.service';
import { NestLoggerAdapter } from './logger/nest-logger-adapter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  // Use custom logger
  const loggerService = app.get(LoggerService);
  app.useLogger(new NestLoggerAdapter(loggerService));

  // Enable CORS
  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // Enable versioning
  app.enableVersioning({
    type: VersioningType.URI,
  });

  // Set global prefix
  app.setGlobalPrefix('api/v1', {
    exclude: ['/health'],
  });

  // Swagger setup
  const config = new DocumentBuilder()
    .setTitle('Notification Service API')
    .setDescription('Health Check API for notification-service')
    .setVersion('1.0')
    .addServer('http://localhost:3000/', 'Development server')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  document.tags = [
    { name: 'Health' },
    { name: 'Notifications' },
  ];

  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: {
      docExpansion: 'none',
      showRequestHeaders: true,
      showCommonExtensions: true,
      filter: true,
    },
    customSiteTitle: 'Notification Service API Documentation',
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);

  loggerService.log(`Application is running on: http://localhost:${port}`, 'Bootstrap');
  loggerService.log(`API Documentation available at: http://localhost:${port}/docs`, 'Bootstrap');
  loggerService.log(`Health Check available at: http://localhost:${port}/health`, 'Bootstrap');
}

bootstrap();
