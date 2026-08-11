import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../crypto/crypto.service';
import { XMLBuilder, XMLParser } from 'fast-xml-parser';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class TraService {
  private parser = new XMLParser({
    parseTagValue: false, // Keep everything as strings to avoid Prisma validation errors
    trimValues: true,
  });
  private builder = new XMLBuilder({
    format: true,
    ignoreAttributes: false,
    suppressEmptyNode: true,
  });

  constructor(
    private prisma: PrismaService,
    private crypto: CryptoService,
  ) { }

  /**
   * Builds a signed EFDMS XML response.
   */
  async buildSignedResponse(bodyTag: string, bodyData: any): Promise<string> {
    // Force uppercase keys for TRA compliance
    const upperData: any = {};
    Object.keys(bodyData).forEach(key => {
      upperData[key.toUpperCase()] = bodyData[key];
    });

    const bodyXml = this.builder.build({ [bodyTag.toUpperCase()]: upperData });
    const signature = this.crypto.signResponse(bodyXml);

    return `<?xml version="1.0" encoding="UTF-8"?>
<EFDMS>
${bodyXml}
<EFDMSSIGNATURE>${signature}</EFDMSSIGNATURE>
</EFDMS>`.trim();
  }

  async onModuleInit() {
    // Warm up database connection
    console.log('🔥 Warming up Database connection...');
    await this.prisma.machine.count().catch(() => { });
    console.log('✅ Database is warm and ready.');
  }

  /**
   * POST /api/vfdregreq
   */
  async handleRegistration(xml: string, certSerialBase64: string) {
    console.log(`📬 [VFD] Incoming Registration Request... (Size: ${xml?.length || 0} bytes)`);
    try {
      if (!xml) {
        console.warn('⚠️ [VFD] Received empty registration body');
        return this.buildSignedResponse('EFDMSRESP', { ACKCODE: 5, ACKMSG: 'Empty Request Body' });
      }

      const jsonObj = this.parser.parse(xml);
      const regData = jsonObj.EFDMS?.REGDATA;

      if (!regData) {
        return this.buildSignedResponse('EFDMSRESP', { ACKCODE: 5, ACKMSG: 'Invalid XML Structure' });
      }

      // Try to get serial from header, fallback to XML CERTKEY
      let serialValue = certSerialBase64 ? this.crypto.decodeCertSerial(certSerialBase64) : '';
      if (!serialValue && regData.CERTKEY) {
        serialValue = regData.CERTKEY.toString();
      }

      if (!serialValue) {
        return this.buildSignedResponse('EFDMSRESP', { ACKCODE: 6, ACKMSG: 'Missing Cert-Serial header or CERTKEY in XML' });
      }

      // Handle Hex encoded serials (common in TRA Cert-Serial headers)
      let serial = serialValue;
      if (/^[0-9A-F]+$/i.test(serialValue) && serialValue.length > 10) {
        try {
          serial = Buffer.from(serialValue, 'hex').toString('utf8');
        } catch { }
      }

      const tin = regData.TIN.toString();
      const machine = await this.prisma.machine.findFirst({
        where: {
          serial: { contains: serial }
        },
        include: { registration: true },
      });

      if (!machine) {
        console.warn(`❌ [VFD] Registration failed: Serial [${serial}] not found in Hardware Registry`);
        return this.buildSignedResponse('EFDMSRESP', { ACKCODE: 6, ACKMSG: 'Invalid Serial or Serial not Registered' });
      }

      console.log(`🔍 [VFD] Machine Found: ${machine.taxpayerName} | Database TIN: ${machine.tin} | Request TIN: ${tin}`);

      // Verify signature
      const bodyRegex = /<REGDATA>[\s\S]*<\/REGDATA>/;
      const bodyMatch = xml.match(bodyRegex);
      const bodyXml = bodyMatch ? bodyMatch[0] : '';
      const signature = jsonObj.EFDMS?.EFDMSSIGNATURE;

      console.log(`🔐 [VFD] Verifying Signature for Serial [${machine.serial}]...`);
      const isSignatureValid = this.crypto.verifySignature(bodyXml, signature, machine.pfxFileData as any, machine.certPassword);

      if (!isSignatureValid) {
        console.warn(`❌ [VFD] Registration Rejected: Invalid Signature for Serial [${machine.serial}]`);
        return this.buildSignedResponse('EFDMSRESP', { ACKCODE: 1, ACKMSG: 'Invalid Signature' });
      }

      console.log(`✅ [VFD] Signature Verified! Generating credentials...`);

      // Create Registration Data
      const username = uuidv4().replace(/-/g, '').substring(0, 16);
      const password = uuidv4().replace(/-/g, '').substring(0, 16);
      const regId = `TZ01${Math.floor(Math.random() * 10000000).toString().padStart(8, '0')}`;
      const receiptCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const uin = `09VFD${machine.vfdType.toUpperCase()}-${machine.tin}${machine.supplierTin || '138922421'}${machine.serial}`;

      try {
        // Use a Transaction to ensure Atomicity
        await this.prisma.$transaction(async (tx) => {
          console.log(`💾 [VFD] Atomic Transaction Start: Saving Registration for UIN [${uin}]`);

          await tx.registration.upsert({
            where: { machineId: machine.id },
            update: { regId, uin, receiptCode, username, password, commandCode: 7, commandMsg: 'ACTIVATED' },
            create: { machineId: machine.id, regId, uin, receiptCode, username, password, commandCode: 7, commandMsg: 'ACTIVATED' },
          });

          await tx.machine.update({
            where: { id: machine.id },
            data: { status: 'REGISTERED' },
          });
        });

        console.log(`✅ [VFD] Registration successfully committed to Database for Serial [${machine.serial}]`);

        return this.buildSignedResponse('EFDMSRESP', {
          ACKCODE: 0,
          ACKMSG: 'Registration Successful',
          REGID: regId,
          SERIAL: machine.serial,
          UIN: uin,
          TIN: machine.tin,
          VRN: machine.vrn,
          MOBILE: machine.mobile,
          ADDRESS: machine.address,
          STREET: machine.street,
          CITY: machine.city,
          COUNTRY: machine.country,
          NAME: machine.taxpayerName,
          RECEIPTCODE: receiptCode,
          REGION: machine.taxRegion,
          ROUTINGKEY: 'vfdrct',
          GC: machine.registration?.gc || 0,
          TAXOFFICE: machine.taxOffice,
          USERNAME: username,
          PASSWORD: password,
          TOKENPATH: 'vfdtoken',
          TAXCODES: {
            CODEA: machine.taxCodeA,
            CODEB: machine.taxCodeB,
            CODEC: machine.taxCodeC,
            CODED: machine.taxCodeD,
          },
        });

      } catch (dbError) {
        console.error(`❌ [VFD] TRANSACTION FAILED: Registration rolled back.`, dbError.message);
        return this.buildSignedResponse('EFDMSRESP', { ACKCODE: 1, ACKMSG: 'Database Transaction Failure' });
      }
    } catch (error) {
      console.error('Registration error:', error);
      return this.buildSignedResponse('EFDMSRESP', { ACKCODE: 5, ACKMSG: 'Unhandled Exception' });
    }
  }

  /**
   * POST /vfdtoken
   */
  async handleToken(body: any, res: any) {
    console.log(`🔑 [VFD] Incoming Token Request for User: [${body?.username || 'N/A'}]`);
    if (!body || !body.username) {
      console.warn('⚠️ Token request received with empty or invalid body:', body);
      return res.status(400).json({ error: 'invalid_request', error_description: 'Missing credentials' });
    }

    console.log(`🔍 [DEBUG] Token Request - Username: [${body.username}], Password: [${body.password}]`);

    const registration = await this.prisma.registration.findUnique({
      where: { username: body.username },
      include: { machine: true },
    });

    if (!registration || registration.password !== body.password) {
      console.warn(`❌ [AUTH FAILED] No match for User: [${body.username}] Pass: [${body.password}]`);
      const allRegs = await this.prisma.registration.findMany({ select: { username: true, password: true } });
      console.log('📋 Valid Usernames in DB:', allRegs.map(r => `[${r.username}]`).join(', '));
      return res.status(401).json({ error: 'invalid_grant', error_description: 'Invalid credentials' });
    }

    // Set headers for VFD Commands in multiple casings for compatibility
    const code = registration.commandCode.toString();
    const msg = registration.commandMsg;

    res.set('ACKCODE', code);
    res.set('ACKMSG', msg);
    res.set('Ackcode', code);
    res.set('Ackmsg', msg);
    res.set('ackcode', code);
    res.set('ackmsg', msg);

    console.log(`📡 [TRA PROTOCOL] Token Response Headers -> ACKCODE: ${code} | ACKMSG: ${msg}`);

    // Continue with token logic, the VFD will read the headers and handle codes 8 or 18

    // Check if a valid token already exists (expires in more than 60 seconds to be safe)
    const tokenLifetimeMs = 86399 * 1000;
    const safetyBufferMs = 60 * 1000;
    const reuseThreshold = new Date(Date.now() - (tokenLifetimeMs - safetyBufferMs));
    const existingToken = await this.prisma.token.findFirst({
      where: {
        machineId: registration.machineId,
        createdAt: { gte: reuseThreshold },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingToken && existingToken.accessToken.includes('.')) {
      console.log(`♻️ [VFD] Reusing existing token for Serial [${registration.machine.serial}] | ACKCODE: ${code}`);
      return res.json({
        access_token: existingToken.accessToken,
        token_type: 'bearer',
        expires_in: Math.floor((existingToken.createdAt.getTime() + tokenLifetimeMs - Date.now()) / 1000),
      });
    }

    if (existingToken && !existingToken.accessToken.includes('.')) {
      console.log(`🧹 [VFD] Found old-format token for [${registration.machine.serial}]. Forcing new JWT format...`);
    }

    // Otherwise, cleanup old tokens and create a new one
    await this.prisma.token.deleteMany({
      where: { machineId: registration.machineId },
    });

    const iat = Math.floor(Date.now() / 1000);
    const exp = iat + 86399; // 24 Hours Expiry (86399 seconds)
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64').replace(/=/g, '');
    const payload = Buffer.from(JSON.stringify({ iat: iat, exp: exp, sub: registration.machine.serial })).toString('base64').replace(/=/g, '');
    const signature = uuidv4().replace(/-/g, '').substring(0, 16);

    const accessToken = `${header}.${payload}.${signature}`;

    await this.prisma.token.create({
      data: {
        machineId: registration.machineId,
        accessToken,
        expiresIn: 86399,
      },
    });

    console.log(`🆕 [VFD] Issued new token for Serial [${registration.machine.serial}]`);

    return res.json({
      access_token: accessToken,
      token_type: 'bearer',
      expires_in: 86399,
    });
  }

  /**
   * POST /api/efdmsrctinfo
   */
  async handleReceipt(xml: any, certSerialBase64: string, token: string) {
    let xmlString = xml;
    if (typeof xml === 'object') {
      const builder = new XMLBuilder({ format: true });
      xmlString = builder.build(xml);
    }
    console.log(`\n📡 [RECEIPT] Request Attempt | Cert-Serial: ${certSerialBase64} | Token: ${token?.substring(0, 10)}...`);
    try {
      const dbToken = await this.prisma.token.findUnique({
        where: { accessToken: token || '' },
        include: { machine: { include: { registration: true } } },
      });

      if (!dbToken) {
        console.warn('❌ [RECEIPT] Rejected: Invalid Bearer Token');
        return this.buildSignedResponse('RCTACK', { ACKCODE: 6, ACKMSG: 'Invalid token Bearer' });
      }

      const machine = dbToken.machine;
      console.log(`✅ [RECEIPT] Validated: ${machine.taxpayerName} (#${machine.serial})`);

      // STRICT MODE: Check if machine is BLOCKED or requires RE-REGISTRATION
      if (machine.registration?.commandCode === 8) {
        console.warn(`🛑 [RECEIPT] BLOCKED: Serial [${machine.serial}] attempted upload while status is Code 8`);
        return this.buildSignedResponse('RCTACK', {
          RCTNUM: '0',
          DATE: '',
          TIME: '',
          ACKCODE: 8,
          ACKMSG: machine.registration.commandMsg || 'Device Blocked by TRA'
        });
      }
      if (machine.registration?.commandCode === 18) {
        console.warn(`🛑 [RECEIPT] RE-REG: Serial [${machine.serial}] attempted upload while status is Code 18`);
        return this.buildSignedResponse('RCTACK', {
          RCTNUM: '0',
          DATE: '',
          TIME: '',
          ACKCODE: 18,
          ACKMSG: 'Re-Registration Required'
        });
      }

      const jsonObj = this.parser.parse(xmlString);
      const rct = jsonObj.EFDMS?.RCT;

      if (!rct) {
        console.warn('❌ [VFD] Receipt rejected: Invalid XML Structure');
        return this.buildSignedResponse('RCTACK', { ACKCODE: 5, ACKMSG: 'Invalid XML Structure' });
      }

      // Verify signature
      const bodyRegex = /<RCT>[\s\S]*<\/RCT>/;
      const bodyMatch = xmlString.match(bodyRegex);
      const bodyXml = bodyMatch ? bodyMatch[0] : '';
      const signature = jsonObj.EFDMS?.EFDMSSIGNATURE;

      if (!this.crypto.verifySignature(bodyXml, signature, machine.pfxFileData as any, machine.certPassword)) {
        console.warn(`❌ [VFD] Receipt rejected: Invalid Signature for Serial [${machine.serial}]`);
        return this.buildSignedResponse('RCTACK', { ACKCODE: 2, ACKMSG: 'Invalid Signature' });
      }

      // Check for duplicates (Idempotency)
      const existingReceipt = await this.prisma.receipt.findFirst({
        where: {
          machineId: machine.id,
          rctNum: parseInt(rct.RCTNUM),
        }
      });

      if (existingReceipt) {
        console.log(`⚠️ [VFD] Duplicate receipt [${rct.RCTNUM}] received for Serial [${machine.serial}]. Skipping save, returning ACK.`);
        return this.buildSignedResponse('RCTACK', {
          RCTNUM: rct.RCTNUM,
          DATE: rct.DATE,
          TIME: rct.TIME,
          ACKCODE: 0,
          ACKMSG: 'Success (Duplicate Skip)',
        });
      }

      // Store receipt
      await this.prisma.receipt.create({
        data: {
          machineId: machine.id,
          rctNum: parseInt(rct.RCTNUM),
          date: rct.DATE,
          time: rct.TIME,
          tin: rct.TIN,
          regId: rct.REGID,
          efdSerial: rct.EFDSERIAL,
          custIdType: rct.CUSTIDTYPE,
          custId: rct.CUSTID,
          custName: rct.CUSTNAME,
          mobileNum: rct.MOBILENUM,
          dc: parseInt(rct.DC || 0),
          gc: parseInt(rct.GC || 0),
          zNum: rct.ZNUM || '0',
          rctvNum: rct.RCTVNUM || '0',
          totalTaxExcl: parseFloat(rct.TOTALTAXEXCL || 0),
          totalTaxIncl: parseFloat(rct.TOTALTAXINCL || 0),
          discount: parseFloat(rct.DISCOUNT || 0),
          items: rct.ITEMS || [],
          payments: rct.PAYMENTS || [],
          vatTotals: rct.VATTOTALS || [],
          rawXml: xml,
          status: 'SUCCESS',
        },
      });

      console.log(`✅ [VFD] Receipt [${rct.RCTNUM}] successfully saved for Serial [${machine.serial}]`);

      // Update counters
      await this.prisma.registration.update({
        where: { machineId: machine.id },
        data: {
          gc: parseInt(rct.GC || 0),
          dc: parseInt(rct.DC || 0),
        },
      });

      return this.buildSignedResponse('RCTACK', {
        RCTNUM: rct.RCTNUM,
        DATE: rct.DATE,
        TIME: rct.TIME,
        ACKCODE: 0,
        ACKMSG: 'Success',
      });
    } catch (error) {
      console.error('Receipt error:', error);
      return this.buildSignedResponse('RCTACK', { ACKCODE: 1, ACKMSG: 'Unhandled Exception' });
    }
  }

  /**
   * POST /api/efdmszreport
   */
  async handleZReport(xml: string, certSerialBase64: string, token: string) {
    console.log(`\n📡 [Z-REPORT] Request Attempt | Cert-Serial: ${certSerialBase64} | Token: ${token?.substring(0, 10)}...`);
    try {
      let xmlString = xml;
      if (typeof xml === 'object') {
        const builder = new XMLBuilder({ format: true });
        xmlString = builder.build(xml);
      }

      const dbToken = await this.prisma.token.findUnique({
        where: { accessToken: token || '' },
        include: { machine: { include: { registration: true } } },
      });

      if (!dbToken) {
        console.warn('❌ [Z-REPORT] Rejected: Invalid Bearer Token');
        return this.buildSignedResponse('ZACK', { ACKCODE: 6, ACKMSG: 'Invalid token Bearer' });
      }

      const machine = dbToken.machine;
      console.log(`✅ [Z-REPORT] Validated: ${machine.taxpayerName} (#${machine.serial})`);

      // STRICT MODE: Check if machine is BLOCKED or requires RE-REGISTRATION
      if (machine.registration?.commandCode === 8) {
        console.warn(`🛑 [Z-REPORT] BLOCKED: Serial [${machine.serial}] attempted upload while status is Code 8`);
        return this.buildSignedResponse('ZACK', { ACKCODE: 8, ACKMSG: machine.registration.commandMsg || 'Device Blocked by TRA' });
      }
      if (machine.registration?.commandCode === 18) {
        console.warn(`🛑 [Z-REPORT] RE-REG: Serial [${machine.serial}] attempted upload while status is Code 18`);
        return this.buildSignedResponse('ZACK', { ACKCODE: 18, ACKMSG: 'Re-Registration Required' });
      }

      const jsonObj = this.parser.parse(xmlString);
      const zReport = jsonObj.EFDMS?.ZREPORT;

      if (!zReport) {
        console.warn('❌ [Z-REPORT] Rejected: Missing <ZREPORT> tag in XML');
        return this.buildSignedResponse('ZACK', { ACKCODE: 5, ACKMSG: 'Invalid XML Structure' });
      }

      // Verify signature
      const bodyRegex = /<ZREPORT>[\s\S]*<\/ZREPORT>/;
      const bodyMatch = xmlString.match(bodyRegex);
      const bodyXml = bodyMatch ? bodyMatch[0] : '';
      const signature = jsonObj.EFDMS?.EFDMSSIGNATURE;

      if (!this.crypto.verifySignature(bodyXml, signature, machine.pfxFileData as any, machine.certPassword)) {
        console.warn(`❌ [Z-REPORT] Rejected: Invalid Signature for Serial [${machine.serial}]`);
        return this.buildSignedResponse('ZACK', { ACKCODE: 2, ACKMSG: 'Invalid Signature' });
      }

      // Check for duplicates (Idempotency)
      const existingReport = await this.prisma.zReport.findFirst({
        where: {
          machineId: machine.id,
          zNumber: String(zReport.ZNUMBER || '0'),
        }
      });

      if (existingReport) {
        console.log(`⚠️ [Z-REPORT] Duplicate report [${zReport.ZNUMBER}] received for Serial [${machine.serial}]. Skipping save.`);
        return this.buildSignedResponse('ZACK', {
          ZNUMBER: zReport.ZNUMBER,
          DATE: zReport.DATE,
          TIME: zReport.TIME,
          ACKCODE: 0,
          ACKMSG: 'Success (Duplicate Skip)',
        });
      }

      // Flatten VAT Totals
      const vatList = Array.isArray(zReport.VATTOTALS?.VAT) ? zReport.VATTOTALS.VAT : (zReport.VATTOTALS?.VAT ? [zReport.VATTOTALS.VAT] : []);
      const vatMap: any = {};
      vatList.forEach((v: any) => {
        const rate = parseFloat(v.VATRATE || 0);
        if (rate === 18) vatMap.A = v;
        else if (rate === 0) vatMap.B = v;
      });

      // Flatten Payments
      const pmtList = Array.isArray(zReport.PAYMENTS?.PAYMENT) ? zReport.PAYMENTS.PAYMENT : (zReport.PAYMENTS?.PAYMENT ? [zReport.PAYMENTS.PAYMENT] : []);
      const pmtMap: any = {};
      pmtList.forEach((p: any) => {
        pmtMap[p.PMTTYPE?.toUpperCase()] = parseFloat(p.PMTAMOUNT || 0);
      });

      // Store Z-Report with full alignment to user table
      await this.prisma.zReport.create({
        data: {
          machineId: machine.id,
          date: String(zReport.DATE || ''),
          time: String(zReport.TIME || ''),
          zNumber: String(zReport.ZNUMBER || '0'),

          dailyTotalAmount: parseFloat(zReport.DAILYTOTALAMOUNT || 0),
          grossTotalAmountSinceDayOne: parseFloat(zReport.GROSS || 0),
          discounts: parseFloat(zReport.DISCOUNTS || 0),

          taxa_total: parseFloat(vatMap.A?.TAXAMOUNT || 0),
          taxa_net_total: parseFloat(vatMap.A?.NETAMOUNT || 0),
          taxb_total: parseFloat(vatMap.B?.TAXAMOUNT || 0),
          taxb_net_total: parseFloat(vatMap.B?.NETAMOUNT || 0),

          total_cash_sales: pmtMap.CASH || 0,
          total_cheque_sales: pmtMap.CHEQUE || 0,
          total_ccard_sales: pmtMap.CCARD || 0,
          total_emoney_sales: pmtMap.EMONEY || 0,
          total_invoices_sales: pmtMap.INVOICE || 0,

          sent: 1,
          payload: xmlString,
          message: 'SUCCESS',

          vrn: machine.vrn,
          tax_office: machine.taxOffice,
          mobile: machine.mobile,
          city: machine.city,
          country: machine.country,
          uin: machine.registration?.uin || '',
          serial_number: machine.serial,
          tin: machine.tin,
          address: machine.address,
          company_name: machine.taxpayerName,

          // Legacy fields
          ticketsFiscal: parseInt(zReport.TICKETSFISCAL || 0),
          ticketsNonFiscal: parseInt(zReport.TICKETSNONFISCAL || 0),
          ticketsVoid: parseInt(zReport.TICKETSVOID || 0),
          ticketsVoidTotal: parseFloat(zReport.TICKETSVOIDTOTAL || 0),
          vatTotals: zReport.VATTOTALS || {},
          payments: zReport.PAYMENTS || {},
        },
      });

      console.log(`✅ [Z-REPORT] Successfully archived closure #${zReport.ZNUMBER} for ${machine.serial}`);

      return this.buildSignedResponse('ZACK', {
        ZNUMBER: zReport.ZNUMBER,
        DATE: zReport.DATE,
        TIME: zReport.TIME,
        ACKCODE: 0,
        ACKMSG: 'Success',
      });
    } catch (error) {
      console.error('Z-Report error:', error);
      return this.buildSignedResponse('ZACK', { ACKCODE: 1, ACKMSG: 'Unhandled Exception' });
    }
  }

  /**
   * GET /efdmsRctVerify/:code
   */
  async getReceiptDetail(code: string) {
    const receipt = await this.prisma.receipt.findFirst({
      where: {
        rctvNum: {
          equals: code,
          mode: 'insensitive',
        },
      },
      include: {
        machine: true,
      },
    });

    if (!receipt) {
      throw new Error('Receipt not found');
    }

    // Parse items from the stored JSON or XML
    let items = receipt.items;
    if (!items || (Array.isArray(items) && items.length === 0)) {
      const jsonObj = this.parser.parse(receipt.rawXml);
      items = jsonObj.EFDMS?.RCT?.ITEMS?.ITEM;
      if (items && !Array.isArray(items)) items = [items];
    }

    return {
      ...receipt,
      items: items || [],
    };
  }

  async verifyReceipt(code: string) {
    if (!code) return 'Invalid verification request. Missing code.';

    // code is usually RCTVNUM_TIME or just RCTVNUM
    const [rctvNum] = code.split('_');
    const receipt = await this.prisma.receipt.findFirst({
      where: { rctvNum },
      include: { machine: true },
    });

    if (!receipt) return 'Receipt not found';

    // Modern Premium HTML for verification
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Receipt Verified | TRA Sandbox</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
          <style>
              body { font-family: 'Inter', sans-serif; background: #f8fafc; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
              .card { background: white; width: 100%; max-width: 400px; border-radius: 24px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.08); overflow: hidden; position: relative; }
              .header { background: #0f172a; color: white; padding: 40px 30px; text-align: center; position: relative; }
              .status-badge { background: #22c55e; color: white; font-weight: 800; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; padding: 6px 16px; border-radius: 99px; position: absolute; top: -14px; left: 50%; transform: translateX(-50%); border: 4px solid white; box-shadow: 0 10px 15px -3px rgba(34, 197, 94, 0.3); }
              .checkmark { width: 64px; height: 64px; background: #22c55e; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; box-shadow: 0 0 0 10px rgba(34, 197, 94, 0.1); }
              .checkmark svg { width: 32px; height: 32px; color: white; }
              .header h1 { font-size: 20px; margin: 0; font-weight: 800; letter-spacing: -0.02em; }
              .content { padding: 30px; }
              .row { display: flex; justify-content: space-between; margin-bottom: 20px; border-bottom: 1px dashed #e2e8f0; padding-bottom: 15px; }
              .row:last-child { border: none; }
              .label { color: #64748b; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
              .value { color: #0f172a; font-weight: 600; font-size: 14px; text-align: right; }
              .total-row { background: #f1f5f9; margin: 10px -30px -30px; padding: 30px; display: flex; justify-content: space-between; align-items: center; }
              .total-label { color: #0f172a; font-weight: 800; font-size: 16px; }
              .total-value { color: #0f172a; font-weight: 800; font-size: 24px; letter-spacing: -0.05em; }
              .footer { text-align: center; margin-top: 30px; color: #94a3b8; font-size: 12px; font-weight: 500; }
          </style>
      </head>
      <body>
          <div class="card">
              <div class="header">
                  <div class="status-badge">Authentic Receipt</div>
                  <div class="checkmark">
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>
                  </div>
                  <h1>Receipt Verified</h1>
              </div>
              <div class="content">
                  <div class="row">
                      <div class="label">Receipt Number</div>
                      <div class="value">#${receipt.rctNum}</div>
                  </div>
                  <div class="row">
                      <div class="label">Date & Time</div>
                      <div class="value">${receipt.date} ${receipt.time}</div>
                  </div>
                  <div class="row">
                      <div class="label">Taxpayer</div>
                      <div class="value">${receipt.machine?.taxpayerName || 'Registered Vendor'}</div>
                  </div>
                  <div class="row">
                      <div class="label">TIN Number</div>
                      <div class="value">${receipt.tin}</div>
                  </div>
                  <div class="row">
                      <div class="label">Customer</div>
                      <div class="value">${receipt.custName || 'Cash Sale'}</div>
                  </div>
                  <div class="total-row">
                      <div class="total-label">Total Paid</div>
                      <div class="total-value">TZS ${receipt.totalTaxIncl.toLocaleString()}</div>
                  </div>
              </div>
          </div>
      </body>
      </html>
    `;
  }
}
