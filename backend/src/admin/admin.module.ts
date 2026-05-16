import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { PdfService } from './pdf.service';

@Module({
  controllers: [AdminController],
  providers: [AdminService, PdfService]
})
export class AdminModule {}
