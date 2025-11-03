import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TerminusModule } from '@nestjs/terminus';
import { HealthModule } from './module/health.module';
import { NotificationModule } from './module/notification.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    TerminusModule,
    HealthModule,
    NotificationModule,
  ],
})
export class AppModule {}
