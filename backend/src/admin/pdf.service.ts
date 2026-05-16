import { Injectable } from '@nestjs/common';
const PDFDocument = require('pdfkit');
import { Response } from 'express';

@Injectable()
export class PdfService {
  async generateReceiptPdf(receipt: any, res: Response) {
    const doc = new PDFDocument({
      size: [226.77, 841.89], // ~80mm width (thermal)
      margins: { top: 10, bottom: 10, left: 15, right: 15 },
    });

    // Pipe to response
    doc.pipe(res);

    // --- Watermark (SPECIMEN) ---
    doc.save();
    doc.fillColor('red');
    doc.fillOpacity(0.15);
    doc.fontSize(40);
    doc.rotate(-45, { origin: [113, 200] });
    doc.text('SPECIMEN', 0, 200, { align: 'center', width: 226 });
    doc.text('SPECIMEN', 0, 400, { align: 'center', width: 226 });
    doc.text('SPECIMEN', 0, 600, { align: 'center', width: 226 });
    doc.restore();

    // --- Header ---
    doc.fillColor('black').fillOpacity(1);
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text(receipt.machine?.taxpayerName || 'TRA SANDBOX VENDOR', { align: 'center' });
    doc.fontSize(8).font('Helvetica');
    doc.text('TIN: ' + (receipt.tin || '000-000-000'), { align: 'center' });
    doc.text('VRN: ' + (receipt.machine?.vrn || 'N/A'), { align: 'center' });
    doc.text('SERIAL: ' + (receipt.machine?.serial || 'N/A'), { align: 'center' });
    doc.text('UIN: ' + (receipt.machine?.uin || 'N/A'), { align: 'center' });
    doc.moveDown();

    doc.text('-------------------------------------------', { align: 'center' });
    doc.fontSize(9).font('Helvetica-Bold');
    doc.text('FISCAL RECEIPT', { align: 'center' });
    doc.fontSize(8).font('Helvetica');
    doc.text('-------------------------------------------', { align: 'center' });
    doc.moveDown(0.5);

    // --- Body ---
    doc.text(`DATE: ${receipt.date}`);
    doc.text(`TIME: ${receipt.time}`);
    doc.text(`RCT NUM: ${receipt.rctNum}`);
    doc.text(`Z NUM: ${receipt.zNum || 'N/A'}`);
    doc.moveDown();

    // Items Header
    doc.font('Helvetica-Bold');
    doc.text('Description', { continued: true });
    doc.text('Qty', { align: 'center', continued: true });
    doc.text('Amount', { align: 'right' });
    doc.text('-------------------------------------------');
    doc.font('Helvetica');

    // Items (Dummy items if not present in DB)
    let items = receipt.items || [{ description: 'General Goods', qty: 1, amount: receipt.totalTaxIncl }];
    
    // Fast-xml-parser might return a single object instead of an array for one item
    if (!Array.isArray(items)) {
      items = [items];
    }

    items.forEach((item: any) => {
      doc.text(`${item.description}`, { continued: true });
      doc.text(`${item.qty || 1}`, { align: 'center', continued: true });
      doc.text(`${(item.amount || 0).toLocaleString()}`, { align: 'right' });
    });

    doc.moveDown();
    doc.text('-------------------------------------------');
    doc.font('Helvetica-Bold');
    doc.fontSize(10);
    doc.text('TOTAL (TZS)', { continued: true });
    doc.text(`${(receipt.totalTaxIncl || 0).toLocaleString()}`, { align: 'right' });
    doc.fontSize(8).font('Helvetica');
    doc.text('-------------------------------------------');
    doc.moveDown();

    // --- Footer ---
    doc.fontSize(7);
    doc.text('CUSTOMER: ' + (receipt.custName || 'CASH SALE'), { align: 'center' });
    doc.moveDown();
    
    // Verification URL / QR placeholder
    doc.text('Verification Code:', { align: 'center' });
    doc.fontSize(8).font('Helvetica-Bold');
    doc.text(receipt.rctvNum || 'N/A', { align: 'center' });
    doc.moveDown();

    doc.fontSize(7).font('Helvetica-Oblique');
    doc.text('*** End of Fiscal Receipt (Sandbox) ***', { align: 'center' });

    // Finalize PDF
    doc.end();
  }
}
