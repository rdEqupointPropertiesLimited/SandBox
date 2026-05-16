import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../crypto/crypto.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private crypto: CryptoService,
  ) {}

  async createMachine(data: any) {
    // 1. Generate Serial Number if not provided (Format: 10TZ + 6 digits)
    const serial = data.serial || `10TZ${Math.floor(100000 + Math.random() * 900000)}`;

    // 2. Generate certificate password if not provided
    const certPassword = data.certPassword || uuidv4().split('-')[0];
    
    // 3. Generate PFX and CertKey
    const { pfx, certKey } = this.crypto.generatePfx(serial, certPassword);

    // 4. Save to database
    const machine = await this.prisma.machine.create({
      data: {
        taxpayerName: data.taxpayerName,
        tin: data.tin,
        vrn: data.vrn || 'NOT REGISTERED',
        mobile: data.mobile,
        address: data.address,
        street: data.street,
        city: data.city,
        country: data.country || 'TANZANIA',
        taxRegion: data.taxRegion,
        taxOffice: data.taxOffice,
        supplierName: data.supplierName || 'EQUPOINT SYSTEMS LTD',
        supplierTin: data.supplierTin || '138-922-421',
        vfdType: data.vfdType || 'VFDNormal',
        serial: serial,
        certKey: certKey,
        certPassword: certPassword,
        pfxFileData: pfx as any,
        taxCodeA: data.taxCodeA || 18,
        taxCodeB: data.taxCodeB || 0,
        taxCodeC: data.taxCodeC || 0,
        taxCodeD: data.taxCodeD || 0,
        status: 'REGISTERED',
      },
    });

    // 5. Pre-generate Registration Credentials
    const username = uuidv4().replace(/-/g, '').substring(0, 16);
    const password = uuidv4().replace(/-/g, '').substring(0, 16);
    const regId = `TZ01${Math.floor(10000000 + Math.random() * 89999999).toString()}`;
    const receiptCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const sTin = machine.supplierTin || '138-922-421';
    const uin = `09VFD${machine.vfdType.toUpperCase()}-${machine.tin.replace(/-/g, '')}${sTin.replace(/-/g, '')}${machine.serial}`;

    await this.prisma.registration.create({
      data: {
        machineId: machine.id,
        regId,
        uin,
        receiptCode,
        username,
        password,
      },
    });

    // 6. Generate initial Access Token
    await this.refreshToken(machine.id);

    return machine;
  }

  async refreshToken(id: string) {
    const accessToken = uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '');
    await this.prisma.token.create({
      data: {
        machineId: id,
        accessToken,
      },
    });
    return { accessToken };
  }

  async getStats() {
    const [machines, receipts, zReports] = await Promise.all([
      this.prisma.machine.count(),
      this.prisma.receipt.count(),
      this.prisma.zReport.count(),
    ]);

    return {
      machines,
      receipts,
      zReports,
      syncHealth: '99.9%',
      latency: '42ms'
    };
  }

  async getRecentActivity() {
    return this.prisma.receipt.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        machine: {
          select: { serial: true }
        }
      }
    });
  }

  async getReceipts() {
    return this.prisma.receipt.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        machine: {
          select: { serial: true, taxpayerName: true }
        }
      }
    });
  }

  async getZReports() {
    return this.prisma.zReport.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        machine: {
          select: { serial: true, taxpayerName: true }
        }
      }
    });
  }

  async getMachines() {
    return this.prisma.machine.findMany({
      include: { registration: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMachine(id: string) {
    const machine = await this.prisma.machine.findUnique({
      where: { id },
      include: { 
        registration: true,
        tokens: { take: 1, orderBy: { createdAt: 'desc' } },
        receipts: { take: 5, orderBy: { createdAt: 'desc' } },
        zReports: { take: 5, orderBy: { createdAt: 'desc' } }
      },
    });
    if (!machine) throw new NotFoundException('Machine not found');
    return machine;
  }

  async updateMachine(id: string, data: any) {
    return this.prisma.machine.update({
      where: { id },
      data,
    });
  }

  async getPfx(id: string) {
    const machine = await this.prisma.machine.findUnique({ where: { id } });
    if (!machine || !machine.pfxFileData) throw new NotFoundException('PFX not found');
    return {
      buffer: machine.pfxFileData,
      filename: `${machine.serial}.pfx`,
    };
  }

  async getCredentials(id: string) {
    const machine = await this.prisma.machine.findUnique({ 
      where: { id },
      include: { registration: true }
    });
    if (!machine) throw new NotFoundException('Machine not found');

    const content = `TAXPAYER NAME:	${machine.taxpayerName}
TAXPAYER TIN:	${machine.tin}
TAXPAYER VRN:	${machine.vrn}
STREET:	${machine.street || 'N/A'}
CITY:	${machine.city || 'N/A'}
COUNTRY:	${machine.country}
POSTAL ADDRESS:	${machine.address || 'N/A'}
TAX REGION:	${machine.taxRegion}
TAX OFFICE:	${machine.taxOffice}
REQUEST DATE:	${machine.createdAt.toDateString()}
REASON:	
VFD Development Sandbox Provisioning
SUPPLIER NAME:	${machine.supplierName}
SUPPLIER TIN:	${machine.supplierTin}
VFD TYPE:	${machine.vfdType}
SERIAL:	${machine.serial}
CERT KEY:	
${machine.serial}
NOTIFICATION:	
Request has been approved
STATUS:	${machine.status}
CERTIFICATE:	
${machine.serial}.pfx
CERTIFICATE PASSWORD:	${machine.certPassword}

REGISTRATION DETAILS
--------------------
USERNAME:	${machine.registration?.username || 'PENDING'}
PASSWORD:	${machine.registration?.password || 'PENDING'}
UIN:	${machine.registration?.uin || 'PENDING'}
REGISTRATION ID:	${machine.registration?.regId || 'PENDING'}`;

    return {
      content,
      filename: `${machine.serial}.txt`,
    };
  }
  async getCredentialsBySerial(serial: string) {
    const machine = await this.prisma.machine.findUnique({
      where: { serial },
      include: { registration: true }
    });
    if (!machine) throw new NotFoundException('Machine not found');
    return this.getCredentials(machine.id);
  }

  async getReceiptDetail(id: string) {
    const receipt = await this.prisma.receipt.findUnique({
      where: { id },
      include: { machine: true },
    });
    if (!receipt) throw new NotFoundException('Receipt not found');
    return receipt;
  }

  async deleteMachine(id: string) {
    const machine = await this.prisma.machine.findUnique({ where: { id } });
    if (!machine) throw new NotFoundException('Machine not found');

    await this.prisma.$transaction([
      this.prisma.token.deleteMany({ where: { machineId: id } }),
      this.prisma.registration.deleteMany({ where: { machineId: id } }),
      this.prisma.receipt.deleteMany({ where: { machineId: id } }),
      this.prisma.zReport.deleteMany({ where: { machineId: id } }),
      this.prisma.machine.delete({ where: { id } })
    ]);

    return { success: true, message: 'Machine deleted successfully' };
  }
}
