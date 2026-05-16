const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('🗑️ Starting cleanup...');
  await prisma.token.deleteMany({});
  await prisma.receipt.deleteMany({});
  await prisma.zReport.deleteMany({});
  await prisma.registration.deleteMany({});
  await prisma.machine.deleteMany({});
  console.log('✅ All data deleted successfully!');
  await prisma.$disconnect();
}

main().catch(console.error);
