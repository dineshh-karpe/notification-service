#!/bin/bash

# Test Slack Webhook Integration
# Usage: ./test-slack-webhook.sh

BASE_URL="http://localhost:3000/api/v1"
# Replace with your Slack webhook URL or set SLACK_WEBHOOK_URL environment variable
SLACK_WEBHOOK="${SLACK_WEBHOOK_URL:-https://hooks.slack.com/services/YOUR/WEBHOOK/URL}"

echo "🚀 Testing Slack Webhook Integration"
echo "===================================="
echo ""

# Test 1: Basic Slack message with auto-detection
echo "📤 Test 1: Basic Slack message (auto-detected)"
NOTIFICATION_ID=$(curl -s -X POST "$BASE_URL/notifications" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "slack-test-1",
    "channel": "webhook",
    "template": "Hello from Notification Service! 🎉\n\nThis is a test message with template variables: {{message}}",
    "variables": {
      "message": "Slack integration is working!"
    },
    "channelOptions": {
      "url": "'"$SLACK_WEBHOOK"'",
      "slackUsername": "Notification Service Bot",
      "slackIconEmoji": ":rocket:"
    }
  }' | jq -r '.id')

echo "   Notification ID: $NOTIFICATION_ID"
sleep 2

STATUS=$(curl -s "$BASE_URL/notifications/$NOTIFICATION_ID" | jq -r '.status')
echo "   Status: $STATUS"
echo ""

# Test 2: Explicit Slack flag with environment variable approach
echo "📤 Test 2: Slack with explicit flag"
NOTIFICATION_ID2=$(curl -s -X POST "$BASE_URL/notifications" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "slack-test-2",
    "channel": "webhook",
    "template": "Alert: {{alertType}}",
    "variables": {
      "alertType": "High CPU Usage Detected"
    },
    "channelOptions": {
      "url": "'"$SLACK_WEBHOOK"'",
      "slack": true,
      "slackUsername": "System Monitor",
      "slackIconEmoji": ":warning:",
      "slackChannel": "#alerts"
    }
  }' | jq -r '.id')

echo "   Notification ID: $NOTIFICATION_ID2"
sleep 2

STATUS2=$(curl -s "$BASE_URL/notifications/$NOTIFICATION_ID2" | jq -r '.status')
echo "   Status: $STATUS2"
echo ""

# Test 3: Rich message with custom formatting
echo "📤 Test 3: Rich formatted message"
NOTIFICATION_ID3=$(curl -s -X POST "$BASE_URL/notifications" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "slack-test-3",
    "channel": "webhook",
    "template": "Order Update: {{orderId}}",
    "variables": {
      "orderId": "ORD-12345"
    },
    "channelOptions": {
      "url": "'"$SLACK_WEBHOOK"'",
      "slackUsername": "Order System",
      "slackIconEmoji": ":package:"
    }
  }' | jq -r '.id')

echo "   Notification ID: $NOTIFICATION_ID3"
sleep 2

STATUS3=$(curl -s "$BASE_URL/notifications/$NOTIFICATION_ID3" | jq -r '.status')
echo "   Status: $STATUS3"
echo ""

# Summary
echo "📊 Test Summary"
echo "===================================="
echo "Test 1 Status: $STATUS1"
echo "Test 2 Status: $STATUS2"
echo "Test 3 Status: $STATUS3"
echo ""

if [ "$STATUS" == "sent" ] && [ "$STATUS2" == "sent" ] && [ "$STATUS3" == "sent" ]; then
  echo "✅ All tests passed! Check your Slack channel for messages."
else
  echo "❌ Some tests failed. Check the notification status for details."
fi

