import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $connect: vi.fn(),
        $disconnect: vi.fn(),
        user: { findUnique: vi.fn() },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/health (GET) is public', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('/auth/me (GET) requires authentication', () => {
    return request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  it('/conversations (GET) requires authentication', () => {
    return request(app.getHttpServer()).get('/conversations').expect(401);
  });

  it('/users (GET) requires authentication', () => {
    return request(app.getHttpServer()).get('/users').expect(401);
  });

  afterEach(async () => {
    await app.close();
  });
});
