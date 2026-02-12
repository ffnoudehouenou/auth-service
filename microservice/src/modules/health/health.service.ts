// ============================================
// HEALTH SERVICE
// ============================================

import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { RedisService } from '../redis/redis.service';

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  version: string;
  uptime: number;
  checks: {
    [key: string]: {
      status: 'up' | 'down';
      latency?: number;
      message?: string;
    };
  };
}

@Injectable()
export class HealthService {
  private readonly startTime = Date.now();

  constructor(
    @InjectConnection() private readonly mongoConnection: Connection,
    private readonly redisService: RedisService,
  ) {}

  async checkReadiness(): Promise<HealthCheckResult> {
    const checks = await this.performChecks();
    const allUp = Object.values(checks).every((c) => c.status === 'up');

    return {
      status: allUp ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      checks,
    };
  }

  async checkDetailed(): Promise<HealthCheckResult> {
    const checks = await this.performChecks();
    const healthyCount = Object.values(checks).filter((c) => c.status === 'up').length;
    const totalCount = Object.keys(checks).length;

    let status: 'healthy' | 'unhealthy' | 'degraded' = 'healthy';
    if (healthyCount === 0) {
      status = 'unhealthy';
    } else if (healthyCount < totalCount) {
      status = 'degraded';
    }

    return {
      status,
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      checks,
    };
  }

  private async performChecks(): Promise<HealthCheckResult['checks']> {
    const [mongoCheck, redisCheck] = await Promise.all([
      this.checkMongoDB(),
      this.checkRedis(),
    ]);

    return {
      mongodb: mongoCheck,
      redis: redisCheck,
      memory: this.checkMemory(),
    };
  }

  private async checkMongoDB(): Promise<{ status: 'up' | 'down'; latency?: number; message?: string }> {
    const start = Date.now();
    try {
      await this.mongoConnection.db.admin().ping();
      return {
        status: 'up',
        latency: Date.now() - start,
      };
    } catch (error) {
      return {
        status: 'down',
        message: (error as Error).message,
      };
    }
  }

  private async checkRedis(): Promise<{ status: 'up' | 'down'; latency?: number; message?: string }> {
    const start = Date.now();
    try {
      const client = this.redisService.getClient();
      await client.ping();
      return {
        status: 'up',
        latency: Date.now() - start,
      };
    } catch (error) {
      return {
        status: 'down',
        message: (error as Error).message,
      };
    }
  }

  private checkMemory(): { status: 'up' | 'down'; latency?: number; message?: string } {
    const usage = process.memoryUsage();
    const heapUsedMB = Math.round(usage.heapUsed / 1024 / 1024);
    const heapTotalMB = Math.round(usage.heapTotal / 1024 / 1024);
    const usagePercent = Math.round((usage.heapUsed / usage.heapTotal) * 100);

    return {
      status: usagePercent < 90 ? 'up' : 'down',
      message: `${heapUsedMB}MB / ${heapTotalMB}MB (${usagePercent}%)`,
    };
  }
}
