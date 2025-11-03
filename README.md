# Notification ServiceAPI

A minimal NestJS application with health check functionality.

## Features

- Health check endpoint at `/health`
- Swagger documentation at `/docs`
- Industry-standard health check response format
- Minimal and clean codebase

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
   - Application: http://localhost:3000
   - Health Check: http://localhost:3000/health
   - API Documentation: http://localhost:3000/docs

## Available Scripts

- `npm run start:dev` - Start development server with hot reload
- `npm run build` - Build the application
- `npm run start:prod` - Start production server
- `npm run test` - Run unit tests
- `npm run test:e2e` - Run end-to-end tests
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier

## Health Check Response

The `/health` endpoint follows industry standards and returns a clear health status:

### Healthy Response (HTTP 200)
```json
{
  "status": "ok",
  "timestamp": "2025-09-05T16:54:14.000Z",
  "uptime": 123.456,
  "services": {
    "database": {
      "status": "healthy",
      "responseTime": 5
    },
    "redis": {
      "status": "healthy",
      "responseTime": 2
    }
  }
}
```

### Unhealthy Response (HTTP 503)
```json
{
  "status": "error",
  "timestamp": "2025-09-05T16:54:14.000Z",
  "uptime": 123.456,
  "services": {
    "database": {
      "status": "healthy",
      "responseTime": 5
    },
    "redis": {
      "status": "unhealthy",
      "error": "Redis connection failed"
    }
  }
}
```

### Response Fields
- **status**: `"ok"` when healthy, `"error"` when unhealthy
- **timestamp**: Current ISO timestamp
- **uptime**: Application uptime in seconds
- **services**: Object containing health status of each service
  - **status**: `"healthy"` or `"unhealthy"`
  - **responseTime**: Response time in milliseconds (for healthy services)
  - **error**: Error message (for unhealthy services)

## Project Structure

```
src/
├── config/          # Configuration files
├── controller/      # API controllers
├── module/          # Feature modules
├── app.module.ts    # Root module
└── main.ts          # Application entry point
```
