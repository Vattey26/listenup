import { Module } from '@nestjs/common';
import { ProviderService } from './providers.service.js';
import { ProvidersController } from './providers.controller.js';

@Module({
  controllers: [ProvidersController],
  providers: [ProviderService],
})
export class ProvidersModule {}
