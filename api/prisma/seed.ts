import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not set');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

// Fake test password for every seeded account (development only)
const TEST_PASSWORD = 'Passw0rd!';

async function main() {
  // Empty every table and restart the ids at 1, so the seed can be run again
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Message", "Conversation", "User", "Provider", "Helpline" RESTART IDENTITY CASCADE',
  );

  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);

  const [admin, member1, member2, volunteer1] = await Promise.all([
    prisma.user.create({ data: { username: 'admin_01', passwordHash, role: 'ADMIN', approved: true } }),
    prisma.user.create({ data: { username: 'member_01', passwordHash, role: 'MEMBER', approved: true } }),
    prisma.user.create({ data: { username: 'member_02', passwordHash, role: 'MEMBER', approved: true } }),
    prisma.user.create({ data: { username: 'volunteer_01', passwordHash, role: 'VOLUNTEER', approved: true } }),
  ]);
  await prisma.user.create({ data: { username: 'volunteer_02', passwordHash, role: 'VOLUNTEER', approved: false } });

  await prisma.provider.createMany({
    data: [
      { name: 'Sample Community Clinic', type: 'CLINIC', province: 'Phnom Penh', languages: ['Khmer', 'English'], contact: 'Sample contact', priceFrom: 0, priceTo: 0, delivery: 'IN_PERSON', verified: true },
      { name: 'Sample Counselling Centre', type: 'NGO', province: 'Siem Reap', languages: ['Khmer'], contact: 'Sample contact', priceFrom: 0, priceTo: 0, delivery: 'BOTH', verified: true },
      { name: 'Sample Therapist A', type: 'THERAPIST', province: 'Phnom Penh', languages: ['English'], contact: 'Sample contact', priceFrom: 15, priceTo: 30, delivery: 'ONLINE', verified: true },
      { name: 'Sample Therapist B', type: 'THERAPIST', province: 'Battambang', languages: ['Khmer', 'English'], contact: 'Sample contact', priceFrom: 10, priceTo: 25, delivery: 'BOTH', verified: true },
      { name: 'Sample Youth Support NGO', type: 'NGO', province: 'Phnom Penh', languages: ['Khmer'], contact: 'Sample contact', priceFrom: 0, priceTo: 0, delivery: 'ONLINE', verified: true },
      { name: 'Sample Unverified Provider', type: 'CLINIC', province: 'Kampot', languages: ['Khmer'], contact: 'Sample contact', priceFrom: 20, priceTo: 40, delivery: 'IN_PERSON', verified: false },
    ],
  });

  // Obviously fake placeholder numbers. Real numbers are entered by the admin from official pages.
  await prisma.helpline.createMany({
    data: [
      { name: 'Sample Helpline A', phone: '000 000 000', hours: 'Placeholder', languages: ['Khmer'], priority: 1, lastVerified: new Date('2026-01-01') },
      { name: 'Sample Helpline B', phone: '000 000 001', hours: 'Placeholder', languages: ['Khmer', 'English'], priority: 2, lastVerified: new Date('2026-01-01') },
    ],
  });

  const active = await prisma.conversation.create({
    data: { status: 'ACTIVE', memberId: member1.id, volunteerId: volunteer1.id },
  });
  await prisma.message.createMany({
    data: [
      { conversationId: active.id, senderId: volunteer1.id, body: 'Hello, I am here to listen.' },
      { conversationId: active.id, senderId: member1.id, body: 'Message text placeholder.' },
    ],
  });
  await prisma.conversation.create({ data: { status: 'WAITING', memberId: member2.id } });

  console.log(`Seeded. Admin id ${admin.id}. Test password for every account: ${TEST_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
