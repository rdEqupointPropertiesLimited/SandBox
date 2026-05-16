const axios = require('axios');
const { Client } = require('pg');

// --- CONFIGURATION ---
const CONFIG = {
  dbUrl: 'postgresql://postgres:postgres@localhost:5432/tra_sandbox',
  vfdUrl: 'http://localhost:8000/api/receipts',
  concurrency: 10,
  delay: 0,
};

const CUSTOMERS = ['Alice', 'Bob', 'Charlie', 'Delta Corp', 'Echo Ltd'];
const PRODUCTS = ['Item A', 'Item B', 'Item C', 'Service X'];

// --- STATE ---
let metrics = {
  passed: 0,
  failed: 0,
  completed: 0,
  total: 0,
  startTime: null
};

async function sendReceipt(index, mConfig, retryCount = 0) {
  const customer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
  const product = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];

  try {
    await axios.post(CONFIG.vfdUrl, {
      company_id: parseInt(mConfig.companyId),
      machine_id: mConfig.machineId,
      customer_name: customer,
      customer_vrn: 'qwe789',
      customer_id: null,
      customer_id_type: '6',
      customer_phone: null,
      payment_type: '1',
      discount: 0,
      products: [{
        description: `${product} ${index + 1}`,
        amount: 1500,
        quantity: 1,
        tax_group: '1'
      }]
    }, {
      headers: { 
        'Authorization': `Bearer ${mConfig.token}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    metrics.passed++;
    process.stdout.write('\x1b[32m.\x1b[0m');
  } catch (err) {
    const status = err.response?.status;
    if ((!status || status >= 500) && retryCount < 5) {
      await new Promise(r => setTimeout(r, 2000));
      return sendReceipt(index, mConfig, retryCount + 1);
    }
    metrics.failed++;
    process.stdout.write('\x1b[31mF\x1b[0m');
  } finally {
    metrics.completed++;
  }
}

async function runMachineTest(mConfig) {
  console.log(`\n\x1b[34m[RUN]\x1b[0m Machine ${mConfig.machineId} (Batch: ${mConfig.batchSize}, Parallel: ${mConfig.concurrency})`);
  
  for (let i = 0; i < mConfig.batchSize; i += mConfig.concurrency) {
    const chunk = [];
    const end = Math.min(i + mConfig.concurrency, mConfig.batchSize);
    for (let j = i; j < end; j++) {
      chunk.push(sendReceipt(j, mConfig));
    }
    await Promise.all(chunk);
    if (mConfig.delay > 0) await new Promise(r => setTimeout(r, mConfig.delay));
  }
}

async function main() {
  console.log('\x1b[1m--- VFD MULTI-MACHINE STRESS TESTER ---\x1b[0m\n');
  const client = new Client({ connectionString: CONFIG.dbUrl });
  
  try {
    await client.connect();
    const res = await client.query('SELECT * FROM "StressTestConfig" WHERE id = 1');
    if (res.rows.length === 0) {
      console.log('❌ No configuration found. Run the UI first.');
      process.exit(1);
    }
    
    const config = res.rows[0];
    const scenario = config.scenario || 'single';
    const machineConfigs = config.machineConfigs || [];
    
    metrics.startTime = Date.now();

    if (scenario === 'single') {
      const mConfig = {
        machineId: config.machineId,
        companyId: config.companyId,
        token: config.token,
        batchSize: config.batchSize,
        delay: config.delay,
        concurrency: 10
      };
      metrics.total = mConfig.batchSize;
      await runMachineTest(mConfig);
    } else {
      const active = machineConfigs.filter(m => m.active && m.batchSize > 0);
      if (active.length === 0) {
        console.log('❌ No active multi-machine configs found.');
        process.exit(1);
      }
      metrics.total = active.reduce((acc, m) => acc + m.batchSize, 0);
      console.log(`🚀 Starting parallel batch for ${active.length} machines...`);
      await Promise.all(active.map(m => runMachineTest(m)));
    }

    const duration = (Date.now() - metrics.startTime) / 1000;
    console.log(`\n\n\x1b[1m--- TEST COMPLETED ---\x1b[0m`);
    console.log(`Duration:   ${duration.toFixed(2)}s`);
    console.log(`Total:      ${metrics.total}`);
    console.log(`Passed:     \x1b[32m${metrics.passed}\x1b[0m`);
    console.log(`Failed:     \x1b[31m${metrics.failed}\x1b[0m`);
    console.log(`RPM:        ${Math.round((metrics.completed / duration) * 60)}`);

  } catch (err) {
    console.error('❌ FATAL ERROR:', err);
  } finally {
    await client.end();
  }
}

main();
