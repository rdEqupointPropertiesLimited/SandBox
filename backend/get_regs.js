const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const regs = await prisma.registration.findMany({
    include: { machine: true }
  });
  console.log(JSON.stringify(regs, null, 2));
  await prisma.$disconnect();
}

main().catch(console.error);
