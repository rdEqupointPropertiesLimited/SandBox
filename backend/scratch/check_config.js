const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function main() {
  const config = await p.stressTestConfig.findUnique({ where: { id: 1 } });
  console.log('=== StressTestConfig ===');
  console.log(JSON.stringify(config, null, 2));
  await p['$disconnect']();
}

main().catch(e => { console.error(e); process.exit(1); });
