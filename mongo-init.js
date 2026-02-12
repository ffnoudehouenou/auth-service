// ============================================
// MONGODB INITIALIZATION SCRIPT
// ============================================

db = db.getSiblingDB('auth');

// Create collections
db.createCollection('users');
db.createCollection('sessions');
db.createCollection('tokens');

// Create indexes for better performance
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ provider: 1 });
db.users.createIndex({ createdAt: 1 });

db.sessions.createIndex({ userId: 1 });
db.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

db.tokens.createIndex({ userId: 1 });
db.tokens.createIndex({ token: 1 }, { unique: true });
db.tokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

print('MongoDB initialized for Auth Module');
