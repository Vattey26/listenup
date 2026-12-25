import { Module } from '@nestjs/common';
import { HelplinesController } from './helplines.controller.js';
import { HelplinesService } from './helplines.service.js';

@Module({
  controllers: [HelplinesController],
  providers: [HelplinesService],
})
export class HelplinesModule {}
