const { Client } = require('pg');

async function updateConfig() {
  const client = new Client({
    connectionString: "postgresql://postgres:Equ%402026@localhost:5432/tra_sandbox"
  });
  await client.connect();
  
  const res = await client.query(`
    UPDATE "StressTestConfig" 
    SET "apiUrl" = 'http://192.168.1.43:8000/api/receipts'
    WHERE id = 1
  `);
  
  console.log('Config updated:', res.rowCount, 'row(s) affected');
  await client.end();
}

updateConfig().catch(console.error);
