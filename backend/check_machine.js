const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const machine = await prisma.machine.findFirst({
    where: {
      OR: [
        { id: '10TZ492326' },
        { serial: '10TZ492326' }
      ]
    }
  });
  console.log('Machine found:', machine ? 'YES' : 'NO');
  if (machine) console.log('ID:', machine.id);
  await prisma.$disconnect();
}

check();
