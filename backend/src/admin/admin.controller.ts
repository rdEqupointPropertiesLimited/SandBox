import { Controller, Get, Post, Body, Param, Patch, Res, Delete } from '@nestjs/common';
import { AdminService } from './admin.service';
import { PdfService } from './pdf.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Admin')
@Controller('admin')
export class AdminController {
  constructor(
    private adminService: AdminService,
    private pdfService: PdfService,
  ) {}

  @Get('stats')
  getStats() {
    return this.adminService.getStats();
  }

  @Get('recent-activity')
  getRecentActivity() {
    return this.adminService.getRecentActivity();
  }

  @Get('receipts')
  getReceipts() {
    return this.adminService.getReceipts();
  }

  @Get('zreports')
  getZReports() {
    return this.adminService.getZReports();
  }

  @Post('machines')
  createMachine(@Body() data: any) {
    return this.adminService.createMachine(data);
  }

  @Get('machines')
  getMachines() {
    return this.adminService.getMachines();
  }

  @Get('machines/:id')
  getMachine(@Param('id') id: string) {
    return this.adminService.getMachine(id);
  }

  @Patch('machines/:id')
  updateMachine(@Param('id') id: string, @Body() data: any) {
    return this.adminService.updateMachine(id, data);
  }

  @Delete('machines/:id')
  deleteMachine(@Param('id') id: string) {
    return this.adminService.deleteMachine(id);
  }

  @Post('machines/:id/token')
  refreshToken(@Param('id') id: string) {
    return this.adminService.refreshToken(id);
  }

  @Get('machines/:id/pfx')
  async downloadPfx(@Param('id') id: string, @Res() res: any) {
    const { buffer, filename } = await this.adminService.getPfx(id);
    res.set({
      'Content-Type': 'application/x-pkcs12',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    res.send(buffer);
  }

  @Get('machines/:id/credentials')
  async downloadCredentials(@Param('id') id: string, @Res() res: any) {
    const { content, filename } = await this.adminService.getCredentials(id);
    res.set({
      'Content-Type': 'text/plain',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    res.send(content);
  }

  @Get('machines/serial/:serial/credentials')
  async downloadCredentialsBySerial(@Param('serial') serial: string, @Res() res: any) {
    const { content } = await this.adminService.getCredentialsBySerial(serial);
    res.set({ 'Content-Type': 'text/plain' });
    res.send(content);
  }
  @Get('receipts/:id/pdf')
  @ApiOperation({ summary: 'Download fiscal receipt PDF with SPECIMEN watermark' })
  async downloadReceiptPdf(@Param('id') id: string, @Res() res: any) {
    const receipt = await this.adminService.getReceiptDetail(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="receipt-${receipt.rctNum}.pdf"`,
    });
    return this.pdfService.generateReceiptPdf(receipt, res);
  }
}
