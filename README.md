# Notification Service

A scalable notification service built with NestJS that handles multiple notification channels (email, SMS, webhooks, push) with template support, retry mechanisms, rate limiting, and user preference management.

## Features

- ✅ **Multiple Channels**: Email (console logging for prototype), Webhook (real HTTP calls), **Slack webhooks** (auto-detected)
- ✅ **Slack Integration**: Auto-detection, environment variable support, Block Kit, rich formatting
- ✅ **Template Engine**: `{{variable}}` substitution with validation
- ✅ **Retry Logic**: Exponential backoff with configurable max attempts
- ✅ **Rate Limiting**: Token bucket algorithm to prevent abuse
- ✅ **User Preferences**: Opt-out and channel-specific preferences
- ✅ **Status Tracking**: Real-time notification status tracking
- ✅ **Async Processing**: Fire-and-forget with status tracking
- ✅ **Structured Logging**: Winston-based logging with correlation IDs
- ✅ **API Documentation**: Swagger/OpenAPI at `/docs`
- ✅ **Comprehensive Tests**: Unit and E2E tests

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed system design, technical decisions, bottlenecks, and scalability considerations.

## Getting Started

### Prerequisites

- Node.js (>= 18.0.0)
- npm (>= 8.0.0)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run start:dev
```

3. Open your browser and visit:
   - **Application**: http://localhost:3000
   - **API Documentation**: http://localhost:3000/docs
   - **Health Check**: http://localhost:3000/health

## API Endpoints

### Send Notification

Send a notification request. The notification is processed asynchronously.

**POST** `/api/v1/notifications`

```bash
curl -X POST http://localhost:3000/api/v1/notifications \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "channel": "email",
    "template": "Hello {{name}}, your order {{orderId}} is ready!",
    "variables": {
      "name": "John Doe",
      "orderId": "ORD-12345"
    },
    "channelOptions": {
      "subject": "Order Ready",
      "email": "john@example.com"
    }
  }'
```

**Response** (202 Accepted):
```json
{
  "id": "notif-abc123",
  "userId": "user123",
  "channel": "email",
  "status": "pending",
  "createdAt": "2025-01-20T10:00:00.000Z",
  "attempts": 0
}
```

### Get Notification Status

Retrieve the current status of a notification.

**GET** `/api/v1/notifications/:id`

```bash
curl http://localhost:3000/api/v1/notifications/notif-abc123
```

**Response** (200 OK):
```json
{
  "id": "notif-abc123",
  "userId": "user123",
  "channel": "email",
  "status": "sent",
  "createdAt": "2025-01-20T10:00:00.000Z",
  "sentAt": "2025-01-20T10:00:01.234Z",
  "attempts": 1
}
```

**Status Values:**
- `pending`: Notification queued but not yet processed
- `processing`: Currently being sent
- `retrying`: Retrying after a failure
- `sent`: Successfully delivered
- `failed`: Failed after all retry attempts

### Get User Preferences

Get notification preferences for a user.

**GET** `/api/v1/notifications/preferences/:userId`

```bash
curl http://localhost:3000/api/v1/notifications/preferences/user123
```

**Response** (200 OK):
```json
{
  "userId": "user123",
  "optOut": false,
  "channels": {
    "email": true,
    "sms": true,
    "webhook": true,
    "push": true
  },
  "updatedAt": "2025-01-20T10:00:00.000Z"
}
```

### Update User Preferences

Update user notification preferences.

**PUT** `/api/v1/notifications/preferences/:userId`

```bash
curl -X PUT http://localhost:3000/api/v1/notifications/preferences/user123 \
  -H "Content-Type: application/json" \
  -d '{
    "optOut": false,
    "channels": {
      "email": true,
      "sms": false,
      "webhook": true
    }
  }'
```

**Response** (200 OK):
```json
{
  "userId": "user123",
  "optOut": false,
  "channels": {
    "email": true,
    "sms": false,
    "webhook": true,
    "push": true
  },
  "updatedAt": "2025-01-20T10:05:00.000Z"
}
```

## Supported Channels

### Email Channel

For prototype, emails are logged to console instead of actually being sent.

**Example:**
```json
{
  "userId": "user123",
  "channel": "email",
  "template": "Welcome {{name}}!",
  "variables": { "name": "John" },
  "channelOptions": {
    "subject": "Welcome",
    "email": "john@example.com"
  }
}
```

### Webhook Channel

Sends HTTP POST requests to the specified URL. **Auto-detects Slack webhooks** and formats payload accordingly.

#### Generic Webhook Example:
```json
{
  "userId": "user123",
  "channel": "webhook",
  "template": "Order {{orderId}} shipped",
  "variables": { "orderId": "ORD-123" },
  "channelOptions": {
    "url": "https://example.com/webhook",
    "method": "POST",
    "headers": {
      "Authorization": "Bearer token"
    },
    "payload": {
      "customField": "value"
    }
  }
}
```

#### Slack Webhook Example (Auto-detected):
```json
{
  "userId": "user123",
  "channel": "webhook",
  "template": "Order {{orderId}} has been shipped to {{customerName}}",
  "variables": {
    "orderId": "ORD-12345",
    "customerName": "John Doe"
  },
  "channelOptions": {
    "url": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",
    "slackUsername": "Order System",
    "slackIconEmoji": ":package:",
    "slackChannel": "#orders"
  }
}
```

#### Slack Webhook Using Environment Variable:
Set `SLACK_WEBHOOK_URL` in your `.env` file:
```bash
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

Then send notifications with `slack: true` flag (URL is optional if env var is set):
```json
{
  "userId": "user123",
  "channel": "webhook",
  "template": "Alert: {{message}}",
  "variables": { "message": "System is running low on resources" },
  "channelOptions": {
    "slack": true,
    "slackUsername": "System Monitor",
    "slackIconEmoji": ":warning:"
  }
}
```

#### Slack Block Kit Format (Rich Messages):
```json
{
  "userId": "user123",
  "channel": "webhook",
  "template": "Order notification",
  "channelOptions": {
    "url": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",
    "slackBlocks": [
      {
        "type": "header",
        "text": {
          "type": "plain_text",
          "text": "Order Shipped!"
        }
      },
      {
        "type": "section",
        "text": {
          "type": "mrkdwn",
          "text": "Order *ORD-12345* has been shipped!"
        }
      }
    ]
  }
}
```

**Slack Webhook Features:**
- ✅ Auto-detects Slack URLs (contains `slack.com` or `hooks.slack.com`)
- ✅ Formats payload as Slack expects (`text` field instead of `content`)
- ✅ Supports Slack username, icon (emoji or URL), and channel
- ✅ Supports Slack Block Kit for rich messages
- ✅ Supports Slack attachments format
- ✅ Falls back to environment variable `SLACK_WEBHOOK_URL` if URL not provided and `slack: true`

## Template System

Templates support `{{variable}}` substitution:

```
Hello {{name}}, your order {{orderId}} is ready for pickup!
```

Variables are provided in the request:

```json
{
  "variables": {
    "name": "John Doe",
    "orderId": "ORD-12345"
  }
}
```

**Rendered output:**
```
Hello John Doe, your order ORD-12345 is ready for pickup!
```

## Rate Limiting

Rate limiting is applied to all notification endpoints:

- **Limit**: 100 requests per minute per user/IP
- **Headers**: Rate limit info is included in response headers:
  - `X-RateLimit-Limit`: Maximum requests allowed
  - `X-RateLimit-Remaining`: Remaining requests in current window
  - `X-RateLimit-Reset`: When the limit resets
  - `Retry-After`: Seconds to wait before retrying (if rate limited)

**Response** (429 Too Many Requests):
```json
{
  "statusCode": 429,
  "message": "Rate limit exceeded. Please try again later.",
  "retryAfter": 45
}
```

## Retry Mechanism

Notifications automatically retry on failure:

- **Max Attempts**: 3 (configurable)
- **Strategy**: Exponential backoff
- **Initial Delay**: 100ms
- **Max Delay**: 5 seconds
- **Backoff Multiplier**: 2x

Retry delays: 100ms → 200ms → 400ms

## User Preferences

Users can:

1. **Opt-out** of all notifications
2. **Enable/disable specific channels** (email, SMS, webhook, push)
3. Preferences are checked before sending notifications

If a user has opted out or disabled a channel, the notification request will be rejected with a 400 error.

## Error Handling

### Validation Errors (400)

- Missing required fields
- Invalid channel type
- Missing template variables
- User opted out or channel disabled

### Not Found (404)

- Notification ID not found

### Rate Limit (429)

- Too many requests in time window

### Server Errors (500)

- Internal processing errors

## Testing

### Run Unit Tests

```bash
npm run test
```

### Run E2E Tests

```bash
npm run test:e2e
```

### Run with Coverage

```bash
npm run test:cov
```

### Test Rate Limiting & Retry Strategy

A comprehensive test script is provided to verify rate limiting and retry mechanisms.

#### Using the Test Script

```bash
# Make sure the server is running
npm run start:dev

# In another terminal, run the test script
chmod +x test-rate-limit-retry.sh
./test-rate-limit-retry.sh
```

The script will:
1. **Test Rate Limiting**: Send 105 requests rapidly to trigger rate limits
2. **Test Retry Strategy**: Send notification to failing endpoint and monitor retries

#### Manual Testing Examples

**Test Rate Limiting:**
```bash
# Send multiple requests rapidly to trigger rate limit (100/minute)
for i in {1..105}; do
  curl -s -w " Request $i: HTTP %{http_code}\n" \
    -X POST http://localhost:3000/api/v1/notifications \
    -H "Content-Type: application/json" \
    -d "{\"userId\":\"ratetest\",\"channel\":\"email\",\"template\":\"Test $i\",\"variables\":{}}" \
    -o /dev/null
done

# Check rate limit headers
curl -i -X POST http://localhost:3000/api/v1/notifications \
  -H "Content-Type: application/json" \
  -d '{"userId":"test","channel":"email","template":"Test","variables":{}}' | grep -i "rate"
```

**Expected Rate Limit Response:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 2025-11-03T12:36:57.113Z
```

**After exceeding limit (HTTP 429):**
```json
{
  "statusCode": 429,
  "message": "Rate limit exceeded. Please try again later.",
  "retryAfter": 45
}
```

**Test Retry Strategy:**
```bash
# Send notification to non-existent endpoint to trigger retries
NOTIF_ID=$(curl -s -X POST http://localhost:3000/api/v1/notifications \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "retrytest",
    "channel": "webhook",
    "template": "Test retry",
    "variables": {},
    "channelOptions": {"url": "http://localhost:9999/nonexistent"}
  }' | python3 -c "import sys, json; print(json.load(sys.stdin)['id'])")

echo "Notification ID: $NOTIF_ID"

# Check status immediately
curl -s http://localhost:3000/api/v1/notifications/$NOTIF_ID | python3 -m json.tool

# Wait for retries to complete (8-10 seconds)
sleep 10

# Check final status
curl -s http://localhost:3000/api/v1/notifications/$NOTIF_ID | python3 -m json.tool
```

**Expected Retry Response:**
```json
{
  "id": "abc-123",
  "status": "failed",
  "attempts": 3,
  "error": "fetch failed",
  "createdAt": "2025-11-03T12:35:46.621Z"
}
```

**Retry Behavior:**
- **Attempt 1**: Immediate (0ms delay)
- **Attempt 2**: ~100ms delay
- **Attempt 3**: ~200ms delay
- **Max Attempts**: 3
- **Total Time**: ~300ms for all retries

#### Test Results Summary

When running the test script, you should see:

```
=== Rate Limiting Test ===
✅ First rate limit hit at request 102 (HTTP 429)
Results: 101 successful, 4 rate limited

=== Retry Strategy Test ===
Notification ID: abc-123-def
Initial status: processing
Final status: failed
Total attempts: 3
Expected: 3 attempts with exponential backoff delays
```

## Project Structure

```
src/
├── controller/                # API controllers
│   ├── health.controller.ts
│   └── notification.controller.ts
├── model/                     # Domain models, enums, and interfaces
│   └── notification/
│       ├── notification.model.ts
│       ├── notification-channel.enum.ts
│       ├── notification-status.enum.ts
│       └── notification-channel.interface.ts
├── common/                    # Shared/common code
│   └── dto/                   # Data transfer objects
│       └── notification/
│           ├── send-notification.dto.ts
│           ├── notification-response.dto.ts
│           └── user-preference.dto.ts
├── service/                   # Business logic services
│   └── notification/
│       ├── notification.service.ts
│       ├── template.service.ts
│       ├── retry.service.ts
│       ├── user-preference.service.ts
│       ├── notification-store.service.ts
│       └── channels/          # Channel providers (Email, Webhook)
│           ├── email-channel.service.ts
│           ├── webhook-channel.service.ts
│           └── channel-factory.service.ts
├── middleware/                # Middleware (rate limiting, request ID, etc.)
│   ├── rate-limit.middleware.ts
│   └── request-id.middleware.ts
├── logger/                    # Logging service
│   ├── logger.service.ts
│   ├── logger.module.ts
│   └── nest-logger-adapter.ts
├── module/                    # Feature modules
│   ├── health.module.ts
│   └── notification.module.ts
├── config/                    # Configuration files
│   └── app.config.ts
├── app.module.ts              # Root module
└── main.ts                    # Application entry point
test/
├── service/
│   └── notification/          # Unit tests for notification services
│       ├── template.service.spec.ts
│       ├── retry.service.spec.ts
│       └── user-preference.service.spec.ts
├── health/                     # Unit tests for health controller
│   └── health.controller.spec.ts
├── notifications/              # E2E tests for notifications
│   └── notification.e2e-spec.ts
├── app.e2e-spec.ts            # E2E tests for app
└── jest-e2e.json              # E2E test configuration
test-rate-limit-retry.sh       # Manual test script for rate limiting and retry strategy
test-slack-webhook.sh          # Manual test script for Slack webhook integration
```

## Technical Decisions & Justification

### Dependencies

- **NestJS**: Robust framework with excellent TypeScript support, dependency injection, and modular architecture
- **class-validator**: For request validation and type safety
- **@nestjs/swagger**: Auto-generated API documentation
- **uuid**: Generate unique notification IDs
- **winston**: Structured logging with file storage and console output

### Why In-Memory Storage?

For the prototype, we use in-memory Maps for:
- **Speed**: Fastest to implement and demonstrate architecture
- **Simplicity**: No external dependencies for MVP
- **Replaceability**: Easy to swap with Redis/DB later

**Production**: Would use Redis for caching/queues and PostgreSQL for persistence.

### Why Token Bucket Rate Limiting?

- **Fair**: Smooths out traffic spikes
- **Simple**: Easy to understand and implement
- **Effective**: Prevents abuse while allowing legitimate bursts
- **No Dependencies**: Pure implementation without external libraries

### Why Exponential Backoff for Retries?

- **Standard Practice**: Common in distributed systems
- **Prevents Overload**: Gives downstream services time to recover
- **Configurable**: Can tune based on provider characteristics

### Why Winston for Logging?

- **Structured Logging**: JSON format for production, colored console for development
- **File Storage**: Automatic log rotation and separate error logs
- **Correlation IDs**: Built-in support for request tracing
- **Production Ready**: Industry-standard logging library
- **Configurable**: Adjustable log levels via environment variables

## Logging

The service uses Winston for structured logging with correlation IDs and file storage.

### Log Levels

Set log level via environment variable:
```bash
LOG_LEVEL=debug npm run start:dev
```

Available levels: `error`, `warn`, `info`, `debug`, `verbose` (default: `info`)

### Log Files

Logs are automatically stored in the `logs/` directory:
- `logs/error.log` - Only error-level logs
- `logs/combined.log` - All logs (all levels)

**Note**: Log files are in `.gitignore` - they're generated at runtime.

### Log Format

**Console Output (Development):**
```
2025-11-03 23:47:58.230 [info] [NotificationService] [abc-123] Notification sent {"userId":"user1","channel":"email"}
```

**File Output (Production - JSON):**
```json
{
  "level": "info",
  "message": "Notification sent",
  "context": "NotificationService",
  "correlationId": "abc-123",
  "timestamp": "2025-11-03 23:47:58.230",
  "notificationId": "notif-123",
  "userId": "user1",
  "channel": "email"
}
```

### Correlation IDs

All requests automatically receive a correlation ID via `X-Request-ID` header:
- Generated automatically if not provided
- Included in all log entries for request tracing
- Enables tracking requests across distributed systems

### Usage Example

```typescript
import { LoggerService, LogLevel } from '@/logger/logger.service';

@Injectable()
export class MyService {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext('MyService');
  }

  someMethod() {
    // Basic logging
    this.logger.log('Information message');
    this.logger.error('Error occurred', error.stack);
    this.logger.warn('Warning message');
    this.logger.debug('Debug information');

    // Notification-specific logging
    this.logger.logNotification(
      LogLevel.INFO,
      'Notification sent',
      notificationId,
      undefined,
      { userId, channel }
    );

    // Retry logging
    this.logger.logRetry(notificationId, attempt, maxAttempts, error);

    // Rate limit logging
    this.logger.logRateLimit(userId, ip);
  }
}
```

### What Gets Logged

- **Notification Events**: Creation, sending, success, failure
- **Retry Attempts**: All retry attempts with error details
- **Rate Limit Violations**: User/IP and violation details
- **Channel Operations**: Email/webhook send attempts
- **User Preferences**: Updates and changes
- **Errors**: All errors with stack traces
- **Performance**: Response times and operation durations

## Future Enhancements

1. **Persistence Layer**: Replace in-memory storage with Redis/PostgreSQL
2. **Job Queue**: Use BullMQ for better async processing
3. **More Channels**: SMS (Twilio), Push (FCM, APNS)
4. **Template Storage**: Store and version templates
5. **Analytics**: Track delivery rates, open rates, click rates
6. **Webhooks Security**: Add signature verification
7. **Batch Sending**: Optimize for bulk notifications
8. **Scheduling**: Send notifications at specific times
9. **A/B Testing**: Test different templates/messages
10. **Multi-tenancy**: Support multiple organizations

## Available Scripts

- `npm run start:dev` - Start development server with hot reload
- `npm run build` - Build the application
- `npm run start:prod` - Start production server
- `npm run test` - Run unit tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:cov` - Run tests with coverage
- `npm run test:e2e` - Run end-to-end tests
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting

## License

UNLICENSED

## Author

Built as a demonstration of scalable notification service architecture and implementation.
