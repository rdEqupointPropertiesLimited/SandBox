const { Client } = require('pg');

async function checkDb() {
  const client = new Client({
    connectionString: "postgresql://postgres:Equ%402026@localhost:5432/tra_sandbox?schema=public"
  });
  await client.connect();
  
  const tables = ['Machine', 'Registration', 'Token', 'ZReport', 'Receipt', 'StressTestConfig'];
  for (const table of tables) {
    const res = await client.query(`SELECT COUNT(*) FROM "${table}"`);
    console.log(`${table}: ${res.rows[0].count}`);
  }
  
  await client.end();
}

checkDb().catch(console.error);
