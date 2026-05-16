import { Controller, Post, Body, Headers, Get, HttpException, HttpStatus } from '@nestjs/common';
import { VfdApiService } from './vfd-api.service';
import { ApiTags, ApiOperation, ApiBody, ApiHeader } from '@nestjs/swagger';
import axios from 'axios';

@ApiTags('VFD JSON API')
@Controller('api')
export class VfdApiController {
  constructor(private vfdApiService: VfdApiService) {}

  @Post('login')
  @ApiOperation({ summary: 'Login to get VFD Bearer Token' })
  async login(@Body() body: any) {
    return this.vfdApiService.login(body);
  }

  @Post('receipts')
  @ApiOperation({ summary: 'Issue a new VFD receipt (JSON)' })
  @ApiHeader({
    name: 'Authorization',
    description: 'Bearer Token obtained from /api/login',
    required: false,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        company_id: { type: 'number', example: 140 },
        machine_id: { type: 'string', example: '158' },
        payment_type: { type: 'string', example: '1', description: '1:CASH, 2:CHEQUE, 3:CCARD, 4:EMONEY, 5:INVOICE' },
        customer_name: { type: 'string', example: 'John Doe' },
        customer_vrn: { type: 'string', example: '40001234Z' },
        customer_id: { type: 'string', example: 'ID123456' },
        customer_id_type: { type: 'string', example: '6', description: '1:TIN, 2:PASSPORT, 3:DRIVING LICENSE, 4:VOTER ID, 5:NIDA, 6:NONE' },
        customer_phone: { type: 'string', example: '255712345678' },
        discount: { type: 'number', example: 0 },
        products: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              description: { type: 'string', example: 'Item A' },
              amount: { type: 'number', example: 1000 },
              quantity: { type: 'number', example: 1 },
              tax_group: { type: 'string', example: '1', description: '1:A(18%), 2:B, 3:C, 4:D(0%), 5:E(Exempt)' }
            }
          }
        }
      }
    }
  })
  async issueReceipt(
    @Body() payload: any,
    @Headers('Authorization') auth: string,
  ) {
    const token = auth?.replace(/bearer /i, '');
    // In a real scenario, we'd validate the token here.
    // For the sandbox, we allow it if it exists or is the stress test bypass.
    if (!token && !payload.bypass_auth) {
       // throw new UnauthorizedException('Missing Bearer Token');
       // For now, let's be lenient as it's a sandbox
    }
    return this.vfdApiService.issueReceipt(payload, token);
  }

  @Get('stress-test-config')
  @ApiOperation({ summary: 'Get saved stress test configuration' })
  async getConfig() {
    return this.vfdApiService.getConfig();
  }

  @Get('stress-test-multi-machine')
  @ApiOperation({ summary: 'Get all active machine-token pairs for multi-machine stress test' })
  async getMultiMachineConfig() {
    return this.vfdApiService.getMultiMachineConfig();
  }

  @Post('stress-test-config')
  @ApiOperation({ summary: 'Save stress test configuration' })
  async saveConfig(@Body() body: any) {
    return this.vfdApiService.saveConfig(body);
  }

  @Post('proxy-receipt')
  @ApiOperation({ summary: 'Proxy: forward receipt payload to real VFD API (bypasses browser CORS)' })
  async proxyReceipt(
    @Body() body: any,
    @Headers('Authorization') auth: string,
  ) {
    const { target_url, ...payload } = body;
    const url = target_url || 'http://192.168.1.43/api/receipts';
    
    const startTime = Date.now();
    console.log(`\n🚀 [STRESS TEST] Proxying to: ${url}`);
    console.log(`📦 Machine: ${payload.machine_id} | Company: ${payload.company_id}`);

    try {
      const res = await axios.post(url, payload, {
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
        timeout: 10000,
      });
      
      const duration = Date.now() - startTime;
      console.log(`✅ [STRESS TEST] Success! Status: ${res.status} | Latency: ${duration}ms`);
      return { proxied: true, status: res.status, data: res.data };
    } catch (err: any) {
      const duration = Date.now() - startTime;
      const status = err.response?.status || HttpStatus.BAD_GATEWAY;
      console.error(`❌ [STRESS TEST] Failed! Status: ${status} | Error: ${err.message} | Latency: ${duration}ms`);
      
      throw new HttpException(
        { proxied: true, error: err.message, details: err.response?.data },
        status,
      );
    }
  }
}
