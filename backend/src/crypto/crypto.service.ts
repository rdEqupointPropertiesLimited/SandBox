import { Injectable, OnModuleInit } from '@nestjs/common';
import * as forge from 'node-forge';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class CryptoService implements OnModuleInit {
  private sandboxPrivateKey: any;
  private sandboxPublicKey: any;
  private sandboxCert: any;

  onModuleInit() {
    this.initializeSandboxKeys();
  }

  private initializeSandboxKeys() {
    const certPath = path.join(process.cwd(), 'certs', 'sandbox.pfx');
    const certDir = path.dirname(certPath);

    if (!fs.existsSync(certDir)) {
      fs.mkdirSync(certDir, { recursive: true });
    }

    const keys = forge.pki.rsa.generateKeyPair(2048);
    this.sandboxPrivateKey = keys.privateKey;
    this.sandboxPublicKey = keys.publicKey;

    const cert = forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 10);

    const attrs = [
      { name: 'commonName', value: 'TRA VFD Sandbox CA' },
      { name: 'countryName', value: 'TZ' },
      { name: 'organizationName', value: 'Equpoint TRA Sandbox' },
    ];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(this.sandboxPrivateKey, forge.md.sha1.create());
    this.sandboxCert = cert;
  }

  generatePfx(serial: string, password: string): { pfx: Buffer; certKey: string } {
    const keys = forge.pki.rsa.generateKeyPair(2048);
    const cert = forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    
    cert.serialNumber = Buffer.from(serial).toString('hex');
    
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 5);

    const attrs = [
      { name: 'commonName', value: serial },
      { name: 'organizationName', value: 'TRA VFD Taxpayer' },
      { name: 'countryName', value: 'TZ' },
    ];
    cert.setSubject(attrs);
    cert.setIssuer(this.sandboxCert.subject.attributes);
    cert.sign(this.sandboxPrivateKey, forge.md.sha1.create());

    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keys.privateKey, [cert], password, {
      generateLocalKeyId: true,
      friendlyName: serial,
      algorithm: '3des',
    });
    const p12Der = forge.asn1.toDer(p12Asn1).getBytes();
    const pfxBuffer = Buffer.from(p12Der, 'binary');

    return {
      pfx: pfxBuffer,
      certKey: cert.serialNumber.toUpperCase(),
    };
  }

  verifySignature(xmlBody: string, signatureBase64: string, pfxData: Buffer, password: string): boolean {
    try {
      // Use the raw Buffer directly with forge to prevent any byte loss from string conversion
      const pfxBinary = forge.util.createBuffer(new Uint8Array(pfxData));
      const p12Asn1 = forge.asn1.fromDer(pfxBinary);
      
      const p12: any = (forge.pkcs12 as any).pkcs12FromAsn1(p12Asn1, false, password);
      
      const bags = p12.getBags({ bagType: forge.pki.oids.certBag });
      const certBag = bags[forge.pki.oids.certBag][0];
      const publicKey: any = certBag.cert.publicKey;

      const md = forge.md.sha1.create();
      md.update(xmlBody, 'utf8');
      
      const signature = forge.util.decode64(signatureBase64);
      return publicKey.verify(md.digest().getBytes(), signature);
    } catch (error) {
      console.error('Signature verification failed:', error);
      return false;
    }
  }

  signResponse(xmlBody: string): string {
    const md = forge.md.sha1.create();
    md.update(xmlBody, 'utf8');
    const signature = this.sandboxPrivateKey.sign(md);
    return forge.util.encode64(signature);
  }

  decodeCertSerial(headerValue: string): string {
    try {
      return Buffer.from(headerValue, 'base64').toString('utf8');
    } catch {
      return headerValue;
    }
  }
}
