# Notification Service Architecture

## Overview

This document outlines the architecture for a scalable notification service capable of handling 1M+ notifications/day across multiple channels (email, SMS, webhooks, push notifications).

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Applications                      │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ HTTP/REST API
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                      API Gateway Layer                           │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Rate Limiting Middleware                                │   │
│  │  Authentication & Authorization                          │   │
│  │  Request Validation                                      │   │
│  └──────────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                  Notification Service Core                       │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Notification Controller                                  │   │
│  │  - POST /notifications (send)                            │   │
│  │  - GET /notifications/:id (status)                       │   │
│  │  - GET /preferences/:userId (get preferences)            │   │
│  │  - PUT /preferences/:userId (update preferences)         │   │
│  └──────────────────────────────────────────────────────────┘   │
│                          │                                       │
│  ┌───────────────────────▼──────────────────────────────────┐   │
│  │  Notification Service (Orchestrator)                     │   │
│  │  - Template rendering                                    │   │
│  │  - Preference checking                                   │   │
│  │  - Channel selection                                     │   │
│  │  - Retry logic                                           │   │
│  └───────────────────────┬──────────────────────────────────┘   │
│                          │                                       │
│  ┌───────────────────────▼──────────────────────────────────┐   │
│  │  Channel Providers                                       │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │   │
│  │  │   Email     │  │    SMS      │  │  Webhook    │     │   │
│  │  │  Provider   │  │  Provider   │  │  Provider   │     │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘     │   │
│  └──────────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                  Supporting Services                             │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Preferences Service                                     │   │
│  │  - In-memory store (prototype)                           │   │
│  │  - Future: Redis/DB backed                                │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Retry Service                                           │   │
│  │  - Exponential backoff                                   │   │
│  │  - Configurable max attempts                             │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Notification Store                                      │   │
│  │  - In-memory (prototype)                                 │   │
│  │  - Future: Database for persistence                      │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                  External Services                               │
│  - Email Providers (SendGrid, SES, etc.)                         │
│  - SMS Providers (Twilio, etc.)                                 │
│  - Webhook endpoints (customer systems)                         │
└─────────────────────────────────────────────────────────────────┘
```

## Key Technical Decisions

### 1. **Multi-Channel Architecture**
**Decision**: Channel-agnostic notification service with pluggable channel providers

**Rationale**: 
- Separation of concerns: each channel has its own provider
- Easy to add new channels without modifying core logic
- Each channel can have independent retry strategies and rate limits
- Better testability and maintainability

### 2. **Template Engine**
**Decision**: Simple `{{variable}}` substitution with Mustache-like syntax

**Rationale**:
- Lightweight and fast
- Easy to understand and debug
- Sufficient for most use cases
- Can be extended to support conditionals/loops if needed

### 3. **Retry Strategy**
**Decision**: Exponential backoff with configurable max attempts

**Rationale**:
- Handles transient failures gracefully
- Prevents overwhelming downstream services
- Standard practice for distributed systems
- Configurable per channel type

### 4. **Rate Limiting**
**Decision**: Token bucket algorithm with per-user and global limits

**Rationale**:
- Prevents abuse and ensures fair usage
- Protects downstream services from overload
- Configurable limits allow tuning per environment
- Simple to implement and understand

### 5. **In-Memory Storage (Prototype)**
**Decision**: Use in-memory Maps for preferences and notification status

**Rationale**:
- Fast to implement for prototype
- Sufficient for demonstrating architecture
- Easy to replace with Redis/DB in production
- No external dependencies for MVP

### 6. **Async Processing**
**Decision**: Fire-and-forget notification sending with status tracking

**Rationale**:
- Keeps API response times low
- Allows batching and optimization
- Better user experience
- Can be extended with job queue (BullMQ, etc.) for scale

## Likely Bottlenecks & Solutions

### 1. **Single-Threaded Processing**
**Bottleneck**: Node.js single thread limits concurrent notification processing

**Solution**:
- Use worker threads or cluster mode for CPU-intensive tasks
- Implement job queue (BullMQ + Redis) for async processing
- Horizontal scaling with multiple service instances

### 2. **External API Rate Limits**
**Bottleneck**: Email/SMS providers have rate limits

**Solution**:
- Implement rate limiting per provider
- Use multiple provider accounts with load balancing
- Queue notifications and process at provider's allowed rate
- Implement circuit breakers to fail fast

### 3. **Database Write Bottleneck**
**Bottleneck**: Writing notification status for every notification

**Solution**:
- Batch writes to database
- Use write-ahead logs
- Consider time-series databases (InfluxDB) for metrics
- Separate read/write replicas

### 4. **Memory Usage**
**Bottleneck**: Storing all notification statuses in memory

**Solution**:
- Move to Redis or database for persistence
- Implement TTL-based cleanup
- Use streaming/chunking for large result sets
- Pagination for status queries

### 5. **Template Rendering**
**Bottleneck**: Complex template rendering blocking event loop

**Solution**:
- Pre-compile templates
- Cache rendered templates with same variables
- Move to worker threads for heavy processing
- Use streaming for large templates

### 6. **Network Latency**
**Bottleneck**: Synchronous HTTP calls to webhook endpoints

**Solution**:
- Implement connection pooling
- Use HTTP/2 multiplexing
- Implement timeout and circuit breakers
- Consider message queues for async delivery

## Monitoring & Observability Strategy

### 1. **Metrics**
- **Rate Metrics**:
  - Notifications sent per second/minute
  - Notifications per channel
  - Success/failure rates per channel
  - Average delivery time per channel

- **Error Metrics**:
  - Error rate by error type
  - Retry count distribution
  - Timeout rates
  - Circuit breaker trip events

- **Performance Metrics**:
  - API latency (p50, p95, p99)
  - Template rendering time
  - External API call latency
  - Queue depth (when implemented)

### 2. **Logging**
- Structured logging with correlation IDs
- Log levels: ERROR, WARN, INFO, DEBUG
- Log all notification attempts with status
- Log retry attempts and failures
- Log rate limit violations

### 3. **Tracing**
- Distributed tracing for notification flow
- Track notification from API call to delivery
- Identify slow components
- Trace retry attempts

### 4. **Alerting**
- High error rate (>5% failures)
- Latency degradation (p95 > threshold)
- Rate limit violations spike
- Circuit breaker trips
- Queue depth exceeding threshold
- External provider downtime

### 5. **Dashboards**
- Real-time notification throughput
- Channel health status
- Error rate trends
- User preference statistics
- Retry success rate
- Provider status (email, SMS, webhook services)

### 6. **Health Checks**
- External provider connectivity
- Database/Redis connectivity
- Queue system health
- Memory/CPU usage
- Active notification count

## Scalability Path

### Phase 1 (Current - Prototype)
- In-memory storage
- Single instance
- Synchronous processing
- Handles: ~10K notifications/day

### Phase 2 (MVP)
- Redis for caching and job queue
- Database for persistence
- Async job processing (BullMQ)
- Multiple instances behind load balancer
- Handles: ~100K notifications/day

### Phase 3 (Production)
- Horizontal scaling with auto-scaling
- Multi-region deployment
- Advanced queuing (Kafka/Pulsar)
- Database read replicas
- CDN for templates
- Handles: 1M+ notifications/day

### Phase 4 (Enterprise)
- Multi-tenant architecture
- Advanced routing (A/B testing, feature flags)
- ML-based delivery time optimization
- Predictive scaling
- Global edge deployment

## Security Considerations

1. **Authentication**: API keys or OAuth2 tokens
2. **Rate Limiting**: Prevent abuse and DDoS
3. **Input Validation**: Sanitize template variables
4. **Secrets Management**: Secure storage of API keys
5. **Webhook Security**: Signature verification for webhooks
6. **Data Privacy**: PII encryption, GDPR compliance

## Testing Rate Limiting & Retry Strategy

The service includes a comprehensive test script to verify rate limiting and retry mechanisms work correctly.

### Test Script: `test-rate-limit-retry.sh`

This script demonstrates both rate limiting and retry strategy functionality:

#### Rate Limiting Test
- Sends 105 requests rapidly (limit: 100/minute)
- Verifies that requests beyond 100 are rate limited (HTTP 429)
- Checks rate limit headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

**Example Output:**
```
✅ First rate limit hit at request 102 (HTTP 429)
Results: 101 successful, 4 rate limited
```

#### Retry Strategy Test
- Sends notification to non-existent webhook endpoint
- Monitors status changes as retries occur
- Verifies exponential backoff (3 attempts: ~100ms, ~200ms, ~400ms delays)

**Example Output:**
```json
{
  "status": "failed",
  "attempts": 3,
  "error": "fetch failed"
}
```

#### Running the Test

```bash
# Make sure server is running
npm run start:dev

# In another terminal, run the test script
chmod +x test-rate-limit-retry.sh
./test-rate-limit-retry.sh
```

#### Manual Testing Examples

**Test Rate Limiting:**
```bash
# Send 105 requests rapidly
for i in {1..105}; do
  curl -X POST http://localhost:3000/api/v1/notifications \
    -H "Content-Type: application/json" \
    -d "{\"userId\":\"ratetest\",\"channel\":\"email\",\"template\":\"Test $i\",\"variables\":{}}"
done

# Check rate limit headers
curl -i -X POST http://localhost:3000/api/v1/notifications \
  -H "Content-Type: application/json" \
  -d '{"userId":"test","channel":"email","template":"Test","variables":{}}'
```

**Test Retry Strategy:**
```bash
# Send notification to failing endpoint
NOTIF_ID=$(curl -s -X POST http://localhost:3000/api/v1/notifications \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "retrytest",
    "channel": "webhook",
    "template": "Test",
    "variables": {},
    "channelOptions": {"url": "http://localhost:9999/nonexistent"}
  }' | grep -o '"id":"[^"]*"' | cut -d'"' -f4)

# Check status after retries complete
sleep 8
curl http://localhost:3000/api/v1/notifications/$NOTIF_ID
```

### Expected Behavior

**Rate Limiting:**
- First 100 requests: HTTP 202 (Accepted)
- Request 101+: HTTP 429 (Too Many Requests)
- Response headers include rate limit information

**Retry Strategy:**
- Initial status: `processing`
- During retries: `retrying`
- Final status: `sent` (success) or `failed` (after 3 attempts)
- Total attempts: 3 with exponential backoff

## Dependencies & Technologies

### Current (Prototype)
- NestJS: Framework
- TypeScript: Language
- In-memory storage: Maps

### Production Recommendations
- Redis: Caching and job queue
- PostgreSQL/MongoDB: Persistent storage
- BullMQ: Job queue management
- Prometheus: Metrics
- Grafana: Dashboards
- ELK Stack: Logging
- Sentry: Error tracking
- OpenTelemetry: Tracing

