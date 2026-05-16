import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { CryptoModule } from './crypto/crypto.module';
import { AdminModule } from './admin/admin.module';
import { TraModule } from './tra/tra.module';

@Module({
  imports: [PrismaModule, CryptoModule, AdminModule, TraModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
