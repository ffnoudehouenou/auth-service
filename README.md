# 🔐 Auth Module - Microservice Authentication System

A complete authentication module with microservice architecture, microfrontend UI, and comprehensive testing suite.

![Auth Module](https://img.shields.io/badge/Version-1.0.0-blue)
![License](https://img.shields.io/badge/License-MIT-green)
![Tests](https://img.shields.io/badge/Tests-Passing-brightgreen)
![Docker](https://img.shields.io/badge/Docker-Ready-blue)

## 📋 Overview

| Attribute | Details |
|-----------|---------|
| **Role** | User identity and session management |
| **Functions** | Registration, Login, Logout, JWT Tokens, OAuth |
| **Input** | Credentials (email/password, Google, GitHub) |
| **Output** | Access Token + Refresh Token |

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      AUTH MODULE                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌──────────────────┐          ┌──────────────────┐            │
│   │   MICROFRONTEND  │          │   MICROSERVICE   │            │
│   │   (React + Vite) │◄────────►│   (Node.js API)  │            │
│   └──────────────────┘          └──────────────────┘            │
│            │                            │                        │
│            │                            │                        │
│   ┌────────▼────────┐          ┌───────▼────────┐               │
│   │   Zustand Store │          │   JWT Service  │               │
│   │   (State Mgmt)  │          │   (Auth Logic) │               │
│   └─────────────────┘          └────────────────┘               │
│                                        │                         │
│                           ┌────────────┼────────────┐           │
│                           │            │            │           │
│                    ┌──────▼─────┐ ┌────▼───┐ ┌─────▼────┐      │
│                    │  MongoDB   │ │ Redis  │ │  OAuth   │      │
│                    │ (Users DB) │ │(Cache) │ │ Providers│      │
│                    └────────────┘ └────────┘ └──────────┘      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- npm or yarn

### Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run with Docker
docker-compose -f docker-compose.dev.yml up
```

### Production

```bash
# Build the application
npm run build

# Deploy with Docker
docker-compose up -d
```

## 📁 Project Structure

```
auth-module/
├── src/
│   ├── __tests__/           # Test files
│   │   ├── integration/     # Integration tests
│   │   ├── schemas/         # Schema validation tests
│   │   └── services/        # Service unit tests
│   ├── components/          # React components
│   │   ├── auth/            # Auth-specific components
│   │   └── ui/              # Reusable UI components
│   ├── schemas/             # Zod validation schemas
│   ├── services/            # Business logic
│   │   ├── auth.service.ts  # Auth API service
│   │   ├── jwt.service.ts   # JWT handling
│   │   └── storage.service.ts
│   ├── store/               # Zustand state management
│   ├── types/               # TypeScript types
│   └── App.tsx              # Main application
├── .github/workflows/       # CI/CD pipelines
├── docker-compose.yml       # Production Docker config
├── docker-compose.dev.yml   # Development Docker config
├── Dockerfile               # Frontend container
├── Dockerfile.microservice  # Backend container
└── nginx.conf               # Nginx configuration
```

## 🔑 Features

### Authentication Methods

- ✅ **Email/Password** - Traditional registration and login
- ✅ **Google OAuth** - Sign in with Google
- ✅ **GitHub OAuth** - Sign in with GitHub
- ✅ **JWT Tokens** - Secure token-based authentication
- ✅ **Token Refresh** - Automatic token renewal

### Security Features

- 🔒 Password hashing with bcrypt
- 🔒 JWT with short-lived access tokens
- 🔒 Secure refresh token rotation
- 🔒 CSRF protection
- 🔒 Rate limiting
- 🔒 Input validation with Zod

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create new user account |
| POST | `/api/auth/login` | Authenticate user |
| POST | `/api/auth/oauth/:provider` | OAuth authentication |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Invalidate session |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password` | Reset password |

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
npm run test:coverage
```

### Test Coverage

| Module | Coverage |
|--------|----------|
| JWT Service | 100% |
| Auth Service | 95% |
| Storage Service | 100% |
| Validation Schemas | 100% |
| Integration | 90% |

## 🐳 Docker

### Build Images

```bash
# Build frontend
docker build -t auth-frontend -f Dockerfile .

# Build microservice
docker build -t auth-service -f Dockerfile.microservice .
```

### Run Containers

```bash
# Development
docker-compose -f docker-compose.dev.yml up

# Production
docker-compose up -d
```

### Container Ports

| Service | Port |
|---------|------|
| Frontend | 80 |
| API | 3000 |
| MongoDB | 27017 |
| Redis | 6379 |

## 🔄 CI/CD Pipeline

The project includes a comprehensive GitHub Actions workflow:

1. **Lint & Type Check** - Code quality validation
2. **Unit Tests** - Service layer testing
3. **Integration Tests** - Full flow testing
4. **Security Scan** - Vulnerability detection
5. **Docker Build** - Container image creation
6. **Deploy Staging** - Automatic staging deployment
7. **Deploy Production** - Release-triggered production deployment

## 📊 Environment Variables

See `.env.example` for all required environment variables.

Key variables:
- `JWT_SECRET` - Secret key for JWT signing
- `DATABASE_URL` - MongoDB connection string
- `REDIS_URL` - Redis connection string
- `GOOGLE_CLIENT_ID` - Google OAuth client ID
- `GITHUB_CLIENT_ID` - GitHub OAuth client ID

## 📝 License

MIT License - see [LICENSE](LICENSE) for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📧 Support

For support, email support@example.com or open an issue.
