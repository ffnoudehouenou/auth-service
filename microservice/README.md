# 🔐 Auth Microservice

Enterprise-grade Authentication Microservice built with **NestJS**, **Passport.js**, and **MongoDB**.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![NestJS](https://img.shields.io/badge/NestJS-10.x-red)
![Node](https://img.shields.io/badge/Node-20.x-green)

## 📋 Overview

| Attribute | Details |
|-----------|---------|
| **Role** | User identity and session management |
| **Functions** | Registration, Login, Logout, JWT Tokens, OAuth 2.0 |
| **Input** | Credentials (email/password, OAuth tokens) |
| **Output** | Access Token + Refresh Token |

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    AUTH MICROSERVICE                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐         │
│  │   REST API  │    │   Message   │    │   OAuth     │         │
│  │  Endpoints  │    │   Broker    │    │  Providers  │         │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘         │
│         │                  │                   │                │
│         └──────────────────┼───────────────────┘                │
│                            │                                     │
│                   ┌────────▼────────┐                           │
│                   │   Auth Service  │                           │
│                   │   (Business     │                           │
│                   │    Logic)       │                           │
│                   └────────┬────────┘                           │
│                            │                                     │
│         ┌──────────────────┼──────────────────┐                 │
│         │                  │                  │                 │
│    ┌────▼────┐       ┌─────▼─────┐      ┌────▼────┐            │
│    │ MongoDB │       │   Redis   │      │RabbitMQ │            │
│    │ (Users) │       │ (Cache)   │      │ (Events)│            │
│    └─────────┘       └───────────┘      └─────────┘            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## ✨ Features

### Authentication Methods
- ✅ **Email/Password** - Traditional registration and login
- ✅ **Google OAuth** - Sign in with Google
- ✅ **GitHub OAuth** - Sign in with GitHub
- ✅ **Facebook OAuth** - Sign in with Facebook
- ✅ **Microsoft OAuth** - Sign in with Microsoft
- ✅ **LinkedIn OAuth** - Sign in with LinkedIn

### Security Features
- 🔒 Password hashing with bcrypt (12 rounds)
- 🔒 JWT with short-lived access tokens (15m)
- 🔒 Secure refresh token rotation (7d)
- 🔒 Token blacklisting via Redis
- 🔒 Account lockout after failed attempts
- 🔒 Rate limiting per endpoint
- 🔒 Input validation with class-validator
- 🔒 CORS configuration
- 🔒 Helmet security headers

### Inter-Service Communication
- 📡 **REST API** - HTTP endpoints for clients
- 📡 **RabbitMQ** - Event publishing for other services
- 📡 **Redis** - Session caching and token blacklist

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- MongoDB 7+
- Redis 7+
- RabbitMQ 3+

### Development Setup

```bash
# Clone and enter directory
cd microservice

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start dependencies with Docker
docker-compose -f docker-compose.dev.yml up -d

# Run in development mode
npm run start:dev
```

### Production Deployment

```bash
# Build and deploy with Docker
docker-compose up -d --build

# Or build manually
npm run build
npm run start:prod
```

## 📁 Project Structure

```
microservice/
├── src/
│   ├── main.ts                    # Entry point
│   ├── app.module.ts              # Root module
│   ├── config/
│   │   └── configuration.ts       # Environment config
│   └── modules/
│       ├── auth/
│       │   ├── auth.module.ts
│       │   ├── auth.service.ts    # Business logic
│       │   ├── auth.controller.ts # REST endpoints
│       │   ├── oauth.controller.ts# OAuth endpoints
│       │   ├── dto/               # Data transfer objects
│       │   ├── guards/            # Auth guards
│       │   ├── strategies/        # Passport strategies
│       │   └── decorators/        # Custom decorators
│       ├── users/
│       │   ├── users.module.ts
│       │   ├── users.service.ts
│       │   ├── users.controller.ts
│       │   ├── schemas/           # MongoDB schemas
│       │   └── dto/
│       ├── events/                # Message broker
│       │   ├── events.module.ts
│       │   └── events.service.ts
│       ├── redis/                 # Redis cache
│       │   ├── redis.module.ts
│       │   └── redis.service.ts
│       └── health/                # Health checks
│           ├── health.module.ts
│           ├── health.controller.ts
│           └── health.service.ts
├── test/
│   ├── unit/                      # Unit tests
│   ├── integration/               # Integration tests
│   └── jest-e2e.json
├── Dockerfile
├── docker-compose.yml
├── docker-compose.dev.yml
└── package.json
```

## 📡 API Endpoints

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/v1/auth/register` | Register new user | ❌ |
| POST | `/api/v1/auth/login` | Login with email/password | ❌ |
| POST | `/api/v1/auth/refresh` | Refresh access token | ❌ |
| POST | `/api/v1/auth/logout` | Logout current session | ✅ |
| POST | `/api/v1/auth/logout-all` | Logout all devices | ✅ |
| GET | `/api/v1/auth/me` | Get current user | ✅ |
| POST | `/api/v1/auth/verify-email` | Verify email address | ❌ |
| POST | `/api/v1/auth/forgot-password` | Request password reset | ❌ |
| POST | `/api/v1/auth/reset-password` | Reset password | ❌ |

### OAuth

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/auth/oauth/google` | Initiate Google OAuth |
| GET | `/api/v1/auth/oauth/google/callback` | Google callback |
| GET | `/api/v1/auth/oauth/github` | Initiate GitHub OAuth |
| GET | `/api/v1/auth/oauth/github/callback` | GitHub callback |
| GET | `/api/v1/auth/oauth/facebook` | Initiate Facebook OAuth |
| GET | `/api/v1/auth/oauth/microsoft` | Initiate Microsoft OAuth |
| GET | `/api/v1/auth/oauth/linkedin` | Initiate LinkedIn OAuth |

### Users (Admin)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/v1/users` | List all users | Admin |
| GET | `/api/v1/users/me` | Get current user | ✅ |
| PATCH | `/api/v1/users/me` | Update current user | ✅ |
| GET | `/api/v1/users/:id` | Get user by ID | Admin |
| PATCH | `/api/v1/users/:id` | Update user | Admin |
| DELETE | `/api/v1/users/:id` | Delete user | Admin |

### Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Basic health check |
| GET | `/api/v1/health/ready` | Readiness check |
| GET | `/api/v1/health/live` | Liveness check |
| GET | `/api/v1/health/detailed` | Detailed health info |

## 📨 Message Events

The microservice publishes events to RabbitMQ for other services:

| Event | Payload | Description |
|-------|---------|-------------|
| `user.registered` | `{ userId, email, name, provider }` | New user registered |
| `user.logged_in` | `{ userId, email, provider, ip }` | User logged in |
| `user.logged_out` | `{ userId, allDevices }` | User logged out |
| `token.refreshed` | `{ userId }` | Token refreshed |
| `email.verified` | `{ userId, email }` | Email verified |
| `password.reset` | `{ userId }` | Password reset |

### Consuming Events

```javascript
// Example: Notification service consuming auth events
@MessagePattern('user.registered')
async handleUserRegistered(payload) {
  await this.sendWelcomeEmail(payload.email, payload.name);
}
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run unit tests
npm run test:unit

# Run integration tests
npm run test:integration

# Run E2E tests
npm run test:e2e

# Generate coverage report
npm run test:cov
```

### Test Coverage Goals

| Module | Target |
|--------|--------|
| Auth Service | 90%+ |
| Users Service | 85%+ |
| Controllers | 80%+ |
| Guards/Strategies | 85%+ |

## 🐳 Docker

### Build Image

```bash
docker build -t auth-microservice .
```

### Run with Docker Compose

```bash
# Production
docker-compose up -d

# Development
docker-compose -f docker-compose.dev.yml up
```

### Container Ports

| Service | Port |
|---------|------|
| Auth API | 3000 |
| MongoDB | 27017 |
| Redis | 6379 |
| RabbitMQ | 5672, 15672 |
| Mongo Express | 8081 |

## 📄 API Documentation

Swagger documentation is available at:

```
http://localhost:3000/docs
```

## 🔧 Configuration

All configuration is done via environment variables. See `.env.example` for all options.

### Required Variables

| Variable | Description |
|----------|-------------|
| `JWT_SECRET` | Secret key for JWT signing (min 32 chars) |
| `DATABASE_URL` | MongoDB connection string |
| `REDIS_HOST` | Redis host |

### OAuth Configuration

To enable OAuth providers, configure their client ID and secret:

```env
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
```

## 🔄 CI/CD

The project includes GitHub Actions workflows:

1. **Lint & Type Check** - Code quality
2. **Unit Tests** - Service layer tests
3. **Integration Tests** - Database & API tests
4. **E2E Tests** - Full flow tests
5. **Security Scan** - Vulnerability detection
6. **Docker Build** - Multi-platform images
7. **Deploy Staging** - Auto-deploy on develop
8. **Deploy Production** - Deploy on release

## 📊 Monitoring

### Health Endpoints

- `/api/v1/health` - Basic liveness
- `/api/v1/health/ready` - Readiness (DB, Redis, etc.)
- `/api/v1/health/detailed` - Full system status

### Recommended Metrics

- Authentication success/failure rates
- Token refresh frequency
- OAuth provider usage
- API response times
- Error rates

## 🛡️ Security Best Practices

1. **Never commit secrets** - Use environment variables
2. **Rotate JWT secrets** regularly
3. **Enable rate limiting** in production
4. **Use HTTPS** in production
5. **Monitor failed login attempts**
6. **Set strong password requirements**
7. **Implement account lockout**

## 📝 License

MIT License - see [LICENSE](LICENSE) for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Write tests for new features
4. Submit a pull request

## 📧 Support

For support, open an issue or contact the team.
