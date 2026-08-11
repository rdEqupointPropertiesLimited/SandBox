import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private _pool: Pool;

  constructor() {
    const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:Equ%402026@localhost:5432/tra_sandbox?schema=public';
    const url = new URL(connectionString);
    
    const pool = new Pool({
      host: url.hostname,
      port: parseInt(url.port),
      user: url.username,
      password: decodeURIComponent(url.password),
      database: url.pathname.substring(1).split('?')[0],
    });

    const adapter = new PrismaPg(pool);
    super({ adapter });
    this._pool = pool;
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
    await this._pool.end();
  }
}
