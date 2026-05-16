import { Controller, Post, Get, Body, Headers, Res, Param, Logger, Query, HttpCode } from '@nestjs/common';
import { TraService } from './tra.service';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('VFD')
@Controller()
export class TraController {
  private readonly logger = new Logger('VfdTraffic');
  
  constructor(private traService: TraService) {}

  @Post('api/vfdRegReq')
  @HttpCode(200)
  async register(
    @Body() xml: string,
    @Headers('Cert-Serial') certSerial: string,
    @Res() res: any,
  ) {
    this.logger.log(`📥 [REGISTRATION] From: ${certSerial}`);
    this.logger.debug(`Payload: ${xml}`);
    
    const responseXml = await this.traService.handleRegistration(xml, certSerial);
    res.set('Content-Type', 'application/xml');
    res.set('ACKCODE', '0');
    res.set('ACKMSG', 'Success');
    res.send(responseXml);
  }

  @Post('vfdtoken')
  async token(@Body() body: any, @Res() res: any) {
    return this.traService.handleToken(body, res);
  }

  @Post('api/efdmsRctInfo')
  @HttpCode(200)
  async postReceipt(
    @Body() xml: string,
    @Headers('Cert-Serial') certSerial: string,
    @Headers('Authorization') auth: string,
    @Query('token') queryToken: string,
    @Res() res: any,
  ) {
    const token = auth?.replace(/bearer /i, '') || queryToken;
    this.logger.log(`📥 [RECEIPT] Token: ${token?.substring(0, 8)}...`);
    
    const responseXml = await this.traService.handleReceipt(xml, certSerial, token);
    res.set('Content-Type', 'application/xml');
    res.set('ACKCODE', '0');
    res.set('ACKMSG', 'Success');
    res.send(responseXml);
  }

  @Post('api/efdmsZReport')
  @Post('api/efdmszreport') // Fallback for lowercase requests
  @HttpCode(200)
  async postZReport(
    @Body() xml: string,
    @Headers('Cert-Serial') certSerial: string,
    @Headers('Authorization') auth: string,
    @Query('token') queryToken: string,
    @Res() res: any,
  ) {
    const token = auth?.replace(/bearer /i, '') || queryToken;
    this.logger.log(`📥 [Z-REPORT] Token: ${token?.substring(0, 8)}...`);
    
    const responseXml = await this.traService.handleZReport(xml, certSerial, token);
    res.set('Content-Type', 'application/xml');
    res.set('ACKCODE', '0');
    res.set('ACKMSG', 'Success');
    res.send(responseXml);
  }

  @Get('efdmsRctVerify/:code')
  async verifyPath(@Param('code') code: string, @Res() res: any) {
    const html = await this.traService.verifyReceipt(code);
    res.set('Content-Type', 'text/html');
    return res.send(html);
  }

  @Get('api/verify/:code')
  async verifyJson(@Param('code') code: string) {
    return this.traService.getReceiptDetail(code);
  }

  @Get('efdmsRctVerify')
  async verify(@Query() query: any, @Res() res: any) {
    const code = query.code || query.v || query.rctvnum;
    const html = await this.traService.verifyReceipt(code);
    res.set('Content-Type', 'text/html');
    return res.send(html);
  }
}
