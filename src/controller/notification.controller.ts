import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { NotificationService } from '@/service/notification/notification.service';
import { UserPreferenceService } from '@/service/notification/user-preference.service';
import { SendNotificationDto } from '@/common/dto/notification/send-notification.dto';
import { NotificationResponseDto } from '@/common/dto/notification/notification-response.dto';
import {
  UpdateUserPreferenceDto,
  UserPreferenceResponseDto,
} from '@/common/dto/notification/user-preference.dto';

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly preferenceService: UserPreferenceService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Send a notification',
    description: 'Submit a notification request. The notification will be processed asynchronously.',
  })
  @ApiBody({ type: SendNotificationDto })
  @ApiResponse({
    status: 202,
    description: 'Notification accepted and queued for processing',
    type: NotificationResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid input or user preferences' })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  async sendNotification(
    @Body() dto: SendNotificationDto,
  ): Promise<NotificationResponseDto> {
    return this.notificationService.sendNotification(dto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get notification status',
    description: 'Retrieve the current status of a notification by ID',
  })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  @ApiResponse({
    status: 200,
    description: 'Notification status retrieved',
    type: NotificationResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  getNotificationStatus(
    @Param('id') id: string,
  ): Promise<NotificationResponseDto> {
    return Promise.resolve(this.notificationService.getNotificationStatus(id));
  }

  @Get('preferences/:userId')
  @ApiOperation({
    summary: 'Get user preferences',
    description: 'Retrieve notification preferences for a user',
  })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User preferences retrieved',
    type: UserPreferenceResponseDto,
  })
  getUserPreferences(
    @Param('userId') userId: string,
  ): UserPreferenceResponseDto {
    const prefs = this.preferenceService.getPreferences(userId);
    return {
      userId: prefs.userId,
      optOut: prefs.optOut,
      channels: prefs.channels,
      updatedAt: prefs.updatedAt,
    };
  }

  @Put('preferences/:userId')
  @ApiOperation({
    summary: 'Update user preferences',
    description: 'Update notification preferences for a user (opt-out, channel preferences)',
  })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiBody({ type: UpdateUserPreferenceDto })
  @ApiResponse({
    status: 200,
    description: 'User preferences updated',
    type: UserPreferenceResponseDto,
  })
  updateUserPreferences(
    @Param('userId') userId: string,
    @Body() dto: UpdateUserPreferenceDto,
  ): UserPreferenceResponseDto {
    return this.preferenceService.updatePreferences(userId, dto);
  }
}

