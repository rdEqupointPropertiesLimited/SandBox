const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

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
const prisma = new PrismaClient({ adapter });

async function main() {
  const config = await prisma.stressTestConfig.findUnique({ where: { id: 1 } });
  console.log('=== StressTestConfig ===');
  console.log(JSON.stringify(config, null, 2));
  await prisma.$disconnect();
  await pool.end();
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
