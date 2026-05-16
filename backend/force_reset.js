const { Client } = require('pg');

async function forceReset() {
  const client = new Client({
    connectionString: "postgresql://postgres:Equ%402026@localhost:5432/tra_sandbox?schema=public"
  });
  await client.connect();
  
  console.log("🚀 Starting Aggressive Force Reset...");
  
  try {
    await client.query('BEGIN');
    await client.query('TRUNCATE TABLE "ZReport", "Token", "Registration", "Machine" RESTART IDENTITY CASCADE;');
    await client.query('COMMIT');
    console.log("✅ ALL DATA WIPED SUCCESSFULLY!");
  } catch (err) {
    await client.query('ROLLBACK');
    console.error("❌ FAILED TO WIPE DATA:", err);
  }
  
  await client.end();
}

forceReset().catch(console.error);
