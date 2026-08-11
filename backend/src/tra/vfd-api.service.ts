import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class VfdApiService {

  constructor(
    private prisma: PrismaService,
  ) { }

  async login(body: any) {
    const REAL_VFD_URL = 'http://192.168.1.43:8000/api/login';
    try {
      const axios = require('axios');
      console.log(`[VFD PROXY] Forwarding login to: ${REAL_VFD_URL}`);
      const res = await axios.post(REAL_VFD_URL, body, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 120000,
      });
      console.log(`[VFD PROXY] Login Success from target: ${res.status}`);
      return res.data;
    } catch (error: any) {
      const errorStatus = error.response?.status || 500;
      const errorData = error.response?.data || null;
      const errorMessage = error.message || 'Unknown Login Proxy Error';

      console.error(`[VFD PROXY] Login FAILED! Status: ${errorStatus} | Msg: ${errorMessage}`);
      throw new HttpException({
        message: errorMessage,
        error: true,
        status: errorStatus,
        details: errorData,
        isProxyError: true
      }, errorStatus);
    }
  }

  async issueReceipt(payload: any, token: string) {
    // Fetch the target URL from DB, fallback to hardcoded if not found
    const config = await this.prisma.stressTestConfig.findUnique({ where: { id: 1 } });
    const REAL_VFD_URL = config?.apiUrl
      ? (config.apiUrl.endsWith('/receipts') ? config.apiUrl : `${config.apiUrl.replace(/\/$/, '')}/receipts`)
      : 'http://192.168.1.43:8000/api/receipts';

    // Loop detection: check if REAL_VFD_URL is pointing back to this sandbox backend
    try {
      const parsedUrl = new URL(REAL_VFD_URL);
      const localPorts = [process.env.PORT || '8000'];
      const isLocalHost = ['localhost', '127.0.0.1', '192.168.1.68'].includes(parsedUrl.hostname) || parsedUrl.hostname.startsWith('192.168.');
      const isLocalPort = localPorts.includes(parsedUrl.port || '80');
      if (isLocalHost && isLocalPort && parsedUrl.pathname.includes('/api/receipts')) {
        const loopError = `Infinite proxy loop detected! The VFD API URL configured in the Stress Test is pointing back to this sandbox itself (${REAL_VFD_URL}). Please update the VFD API Endpoint on the Stress Test page to point to the actual VFD integration server (e.g. http://192.168.1.43:8000).`;
        console.error(`[VFD PROXY] ${loopError}`);
        throw new HttpException({ message: loopError, error: true, status: 400 }, HttpStatus.BAD_REQUEST);
      }
    } catch (e) {
      if (e instanceof HttpException) throw e;
      // Ignore URL parsing errors and let the request proceed/fail normally
    }

    // Log the attempt locally only if machine exists
    let logEntry: any = null;
    try {
      const dbMachine = await this.prisma.machine.findFirst({
        where: {
          OR: [
            { id: payload.machine_id?.toString() },
            { serial: payload.machine_id?.toString() }
          ]
        }
      });

      if (dbMachine) {
        logEntry = await this.prisma.receipt.create({
          data: {
            machineId: dbMachine.id,
            rctNum: 0,
            date: new Date().toISOString().split('T')[0],
            time: new Date().toISOString().split('T')[1].split('.')[0],
            tin: '',
            regId: '',
            efdSerial: payload.machine_id?.toString() || '',
            custIdType: payload.customer_id_type || '6',
            custId: payload.customer_id || null,
            custName: payload.customer_name || null,
            mobileNum: payload.customer_phone || null,
            dc: 0,
            gc: 0,
            zNum: '',
            rctvNum: '',
            totalTaxExcl: 0,
            totalTaxIncl: 0,
            discount: payload.discount || 0,
            items: payload.products || [],
            payments: [],
            vatTotals: [],
            rawXml: JSON.stringify(payload),
            status: 'PENDING',
          },
        });
      } else {
        console.warn(`[VFD PROXY] Machine ${payload.machine_id} not found in local DB. Skipping local log, proceeding with proxy.`);
      }
    } catch (e) {
      console.error('[VFD PROXY] Failed to create local log entry:', e.message);
    }

    try {
      // Forward directly to the real VFD API
      const axios = require('axios');
      console.log(`[VFD PROXY] Forwarding to: ${REAL_VFD_URL}`);
      console.log(`[VFD PROXY] Payload: ${JSON.stringify(payload, null, 2)}`);

      const res = await axios.post(REAL_VFD_URL, payload, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        timeout: 120000,
      });

      console.log(`[VFD PROXY] Success from target: ${res.status}`);

      // Mark as SUCCESS in local DB
      if (logEntry) {
        await this.prisma.receipt.update({
          where: { id: (logEntry as any).id },
          data: { status: 'SUCCESS' },
        }).catch(() => null);
      }

      return res.data;

    } catch (error: any) {
      const errorStatus = error.response?.status || 500;
      const errorData = error.response?.data || null;
      const errorMessage = error.message || 'Unknown Proxy Error';

      console.error(`[VFD PROXY] FAILED! Status: ${errorStatus} | Msg: ${errorMessage}`);

      // Mark as FAILED in local DB safely
      try {
        if (logEntry && (logEntry as any).id) {
          await this.prisma.receipt.update({
            where: { id: (logEntry as any).id },
            data: { status: 'FAILED' },
          });
        }
      } catch (dbErr) {
        console.error('[VFD PROXY] DB Update Failed:', dbErr.message);
      }

      // Throw structured error
      throw new HttpException({
        message: errorMessage,
        error: true,
        status: errorStatus,
        details: errorData,
        isProxyError: true
      }, errorStatus);
    }
  }

  async getConfig() {
    return this.prisma.stressTestConfig.findUnique({
      where: { id: 1 },
    });
  }

  async getMultiMachineConfig() {
    const machines = await this.prisma.registration.findMany({
      where: { commandCode: 7 }, // ACTIVATED
      include: {
        machine: {
          select: { tin: true, id: true }
        }
      }
    });

    const config: any[] = [];
    for (const reg of machines) {
      const token = await this.prisma.token.findFirst({
        where: { machineId: reg.machineId },
        orderBy: { createdAt: 'desc' }
      });
      if (token) {
        config.push({
          machineId: reg.machineId,
          companyId: reg.machine.tin,
          token: token.accessToken,
          active: true,
          batchSize: 10,
          delay: 2000,
          concurrency: 1
        });
      }
    }
    return config;
  }

  async saveConfig(data: any) {
    return this.prisma.stressTestConfig.upsert({
      where: { id: 1 },
      update: {
        apiUrl: data.apiUrl,
        companyId: data.companyId,
        machineId: data.machineId,
        token: data.token,
        batchSize: data.batchSize,
        delay: data.delay,
        scenario: data.scenario || 'single',
        machineConfigs: data.machineConfigs || undefined,
      },
      create: {
        id: 1,
        apiUrl: data.apiUrl,
        companyId: data.companyId,
        machineId: data.machineId,
        token: data.token,
        batchSize: data.batchSize,
        delay: data.delay,
        scenario: data.scenario || 'single',
        machineConfigs: data.machineConfigs || undefined,
      },
    });
  }

  private mapPaymentType(code: string | number): string {
    const map: Record<string, string> = {
      '1': 'CASH',
      '2': 'CHEQUE',
      '3': 'CCARD',
      '4': 'EMONEY',
      '5': 'INVOICE',
    };
    return map[code.toString()] || 'CASH';
  }

  private calculateVatTotals(products: any[]): any[] {
    // Basic calculation for Stress Test
    const totalIncl = products.reduce((acc, p) => acc + (p.amount * p.quantity), 0);
    const net = totalIncl / 1.18;
    const tax = totalIncl - net;

    return [
      {
        VATRATE: 'A',
        NETTAMOUNT: net.toFixed(2),
        TAXAMOUNT: tax.toFixed(2),
      }
    ];
  }
}
