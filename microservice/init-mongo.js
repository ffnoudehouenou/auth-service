// ============================================
// MONGODB INITIALIZATION SCRIPT
// ============================================

// Switch to auth database
db = db.getSiblingDB('auth_db');

// Create collections with validation
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['email', 'name'],
      properties: {
        email: {
          bsonType: 'string',
          description: 'User email address - required and must be unique'
        },
        name: {
          bsonType: 'string',
          description: 'User full name - required'
        },
        password: {
          bsonType: 'string',
          description: 'Hashed password'
        },
        provider: {
          enum: ['local', 'google', 'github', 'facebook', 'microsoft', 'linkedin'],
          description: 'Authentication provider'
        },
        role: {
          enum: ['user', 'admin', 'moderator'],
          description: 'User role'
        },
        status: {
          enum: ['active', 'inactive', 'suspended', 'pending_verification'],
          description: 'Account status'
        }
      }
    }
  }
});

// Create indexes for performance
db.users.createIndex({ email: 1 }, { unique: true, name: 'idx_email_unique' });
db.users.createIndex({ provider: 1, providerId: 1 }, { name: 'idx_provider' });
db.users.createIndex({ status: 1 }, { name: 'idx_status' });
db.users.createIndex({ createdAt: -1 }, { name: 'idx_created_at' });
db.users.createIndex({ emailVerificationToken: 1 }, { 
  sparse: true, 
  expireAfterSeconds: 86400,
  name: 'idx_email_verification_token'
});
db.users.createIndex({ passwordResetToken: 1 }, { 
  sparse: true, 
  expireAfterSeconds: 3600,
  name: 'idx_password_reset_token'
});

// Create sessions collection with TTL index
db.createCollection('sessions');
db.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'idx_session_ttl' });
db.sessions.createIndex({ userId: 1 }, { name: 'idx_session_user' });

// Create audit_logs collection
db.createCollection('audit_logs');
db.audit_logs.createIndex({ userId: 1, action: 1 }, { name: 'idx_audit_user_action' });
db.audit_logs.createIndex({ createdAt: -1 }, { name: 'idx_audit_created_at' });
db.audit_logs.createIndex({ createdAt: 1 }, { 
  expireAfterSeconds: 7776000, // 90 days
  name: 'idx_audit_ttl'
});

print('✅ MongoDB initialized successfully for Auth Microservice');
print('📊 Created collections: users, sessions, audit_logs');
print('🔍 Created indexes for optimal query performance');
