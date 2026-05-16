import { Module } from '@nestjs/common';
import { TraController } from './tra.controller';
import { TraService } from './tra.service';
import { VfdApiController } from './vfd-api.controller';
import { VfdApiService } from './vfd-api.service';

@Module({
  controllers: [TraController, VfdApiController],
  providers: [TraService, VfdApiService]
})
export class TraModule {}
