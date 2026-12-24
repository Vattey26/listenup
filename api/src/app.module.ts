import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ProvidersModule } from './providers/providers.module.js';

@Module({
  imports: [ProvidersModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
