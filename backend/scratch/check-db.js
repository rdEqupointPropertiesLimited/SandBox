const { Client } = require('pg');
const CONFIG = {
  dbUrl: 'postgresql://postgres:Equ@2026@localhost:5432/tra_sandbox',
};

async function checkDb() {
  const client = new Client({ connectionString: CONFIG.dbUrl });
  try {
    await client.connect();
    
    console.log('--- StressTestConfig Columns ---');
    const cols = await client.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'StressTestConfig'");
    console.table(cols.rows);

    console.log('--- Current Config ---');
    const config = await client.query('SELECT * FROM "StressTestConfig" WHERE id = 1');
    console.table(config.rows);

    await client.end();
  } catch (err) {
    console.error('❌ DB ERROR:', err.message);
  }
}

checkDb();
