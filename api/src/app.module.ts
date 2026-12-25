import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { ConversationsModule } from './conversations/conversations.module.js';
import { HealthController } from './health.controller.js';
import { HelplinesModule } from './helplines/helplines.module.js';
import { PrismaModule } from './prisma/prisma.service.js';
import { ProvidersModule } from './providers/providers.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UsersModule,
    ProvidersModule,
    HelplinesModule,
    ConversationsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
