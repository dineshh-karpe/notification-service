#!/bin/bash

echo "=========================================="
echo "Testing Rate Limiting"
echo "=========================================="
echo ""
echo "Rate limit is 100 requests per minute per user"
echo "Sending 105 requests rapidly to trigger rate limit..."
echo ""

# Test rate limiting - send requests rapidly
rate_limited=0
success_count=0

for i in {1..105}; do
  response=$(curl -s -w "\n%{http_code}" -X POST http://localhost:3000/api/v1/notifications \
    -H "Content-Type: application/json" \
    -d "{\"userId\":\"ratetest\",\"channel\":\"email\",\"template\":\"Test {{num}}\",\"variables\":{\"num\":$i}}")
  
  http_code=$(echo "$response" | tail -1)
  body=$(echo "$response" | head -n -1)
  
  if [ "$http_code" == "429" ]; then
    rate_limited=$((rate_limited + 1))
    if [ $rate_limited -eq 1 ]; then
      echo "✅ Rate limit triggered! (HTTP 429)"
      echo "Response: $body"
      echo ""
    fi
  elif [ "$http_code" == "202" ]; then
    success_count=$((success_count + 1))
  fi
  
  # Show progress every 20 requests
  if [ $((i % 20)) -eq 0 ]; then
    echo "Progress: $i requests sent (Success: $success_count, Rate Limited: $rate_limited)"
  fi
done

echo ""
echo "Rate Limiting Test Summary:"
echo "  - Total requests: 105"
echo "  - Successful: $success_count"
echo "  - Rate limited: $rate_limited"
echo ""

echo "=========================================="
echo "Testing Retry Strategy"
echo "=========================================="
echo ""
echo "Sending notification to invalid webhook URL to trigger retries..."
echo ""

# Test retry strategy - send to failing endpoint
notification_response=$(curl -s -X POST http://localhost:3000/api/v1/notifications \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "retrytest",
    "channel": "webhook",
    "template": "Test retry {{num}}",
    "variables": {"num": 123},
    "channelOptions": {
      "url": "http://localhost:9999/nonexistent"
    }
  }')

notification_id=$(echo "$notification_response" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
echo "Notification ID: $notification_id"
echo "Initial status: $(echo "$notification_response" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)"
echo ""
echo "Waiting for retries to complete (max 3 attempts with exponential backoff)..."
echo "Checking status every 2 seconds:"
echo ""

# Monitor status
for i in {1..10}; do
  sleep 2
  status_response=$(curl -s http://localhost:3000/api/v1/notifications/$notification_id)
  status=$(echo "$status_response" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
  attempts=$(echo "$status_response" | grep -o '"attempts":[0-9]*' | grep -o '[0-9]*')
  
  echo "Check $i: Status=$status, Attempts=$attempts"
  
  if [ "$status" == "failed" ] || [ "$status" == "sent" ]; then
    echo ""
    echo "Final status response:"
    echo "$status_response" | python3 -m json.tool 2>/dev/null || echo "$status_response"
    break
  fi
done

echo ""
echo "Retry Strategy Test Summary:"
echo "  - Notification ID: $notification_id"
echo "  - Final status: $status"
echo "  - Total attempts: $attempts"
echo "  - Expected: 3 attempts with exponential backoff delays"
echo ""

