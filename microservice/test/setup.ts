// ============================================
// TEST SETUP
// ============================================

import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  // Start in-memory MongoDB for testing
  mongod = await MongoMemoryServer.create();
  process.env.DATABASE_URL = mongod.getUri();
  process.env.JWT_SECRET = 'test-secret-key';
  process.env.NODE_ENV = 'test';
});

afterAll(async () => {
  if (mongod) {
    await mongod.stop();
  }
});
