import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TerminusModule } from '@nestjs/terminus';
import { HealthModule } from './module/health.module';
import { NotificationModule } from './module/notification.module';
import { LoggerModule } from './logger/logger.module';
import { RequestIdMiddleware } from './middleware/request-id.middleware';
import appConfig from './config/app.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      load: [appConfig],
    }),
    TerminusModule,
    LoggerModule,
    HealthModule,
    NotificationModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply request ID middleware globally
    consumer
      .apply(RequestIdMiddleware)
      .forRoutes('*');
  }
}
