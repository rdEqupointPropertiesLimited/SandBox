const { Client } = require('pg');

async function check() {
  const client = new Client({
    connectionString: "postgresql://postgres:Equ@2026@localhost:5432/tra_sandbox"
  });
  
  try {
    await client.connect();
    console.log('\n--- MACHINES ---');
    const machines = await client.query('SELECT id, serial, "taxpayerName" FROM "Machine"');
    console.table(machines.rows);

    console.log('\n--- REGISTRATIONS ---');
    const regs = await client.query('SELECT "machineId", username, password, "tokenPath" FROM "Registration"');
    console.table(regs.rows);
    
    await client.end();
  } catch (err) {
    console.error(err.message);
  }
}

check();
