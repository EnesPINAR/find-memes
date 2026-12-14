const { PrismaClient } = require('@prisma/client');
const { randomUUID } = require('crypto');

const prisma = new PrismaClient();

const MARKER = '[TEST-BADGE-DUMMY]';

async function findTargetAdmin() {
  const admin =
    (await prisma.user.findFirst({
      where: { username: { equals: 'admin', mode: 'insensitive' } },
    })) ||
    (await prisma.user.findFirst({
      where: { role: { in: ['CEO', 'ADMIN'] }, isActive: true },
      orderBy: { createdAt: 'asc' },
    }));

  if (!admin) {
    console.error('Hata: @admin veya yönetici hesabı bulunamadı.');
    process.exitCode = 1;
    return null;
  }
  return admin;
}

async function clean() {
  const deletedMemes = await prisma.meme.deleteMany({
    where: { title: { startsWith: MARKER } },
  });

  const deletedDetective = await prisma.detectiveRequest.deleteMany({
    where: { title: { startsWith: MARKER } },
  });

  console.log(
    `Temizlendi: ${deletedMemes.count} dummy meme (+ ilişkili puan/kayıt/rapor/etiket) ve ${deletedDetective.count} dummy dedektif kaydı silindi.`,
  );
}

async function seed() {
  const admin = await findTargetAdmin();
  if (!admin) return;

  await clean();

  const now = Date.now();
  const memeIds = [];
  const memeRows = [];

  for (let i = 1; i <= 100; i++) {
    const id = randomUUID();
    memeIds.push(id);
    const padded = String(i).padStart(3, '0');
    const url = `https://picsum.photos/seed/admin-badge-${i}/600/600`;
    memeRows.push({
      id,
      title: `${MARKER} Meme #${padded}`,
      mediaUrl: url,
      thumbnailUrl: url,
      mediaType: 'IMAGE',
      aspectRatio: 1.0,
      uploaderId: admin.id,
      status: 'ACTIVE',
      createdAt: new Date(now - i * 1000),
    });
  }

  await prisma.meme.createMany({ data: memeRows });

  // ratings -> 25 (2. seviye Gümüş: Gurme)
  const ratingRows = memeIds.slice(0, 25).map((memeId) => ({
    id: randomUUID(),
    userId: admin.id,
    memeId,
    score: 5,
    isActive: true,
  }));
  await prisma.rating.createMany({ data: ratingRows, skipDuplicates: true });

  // saves -> 10 (1. seviye Bronz: Meraklı)
  const savedRows = memeIds.slice(0, 10).map((memeId) => ({
    userId: admin.id,
    memeId,
  }));
  await prisma.savedMeme.createMany({ data: savedRows, skipDuplicates: true });

  // reports -> 50 (4. seviye Elmas: Adalet Şövalyesi)
  const reportRows = memeIds.slice(0, 50).map((memeId) => ({
    id: randomUUID(),
    memeId,
    reporterId: admin.id,
    reason: 'Spam',
    description: MARKER,
    status: 'RESOLVED',
  }));
  await prisma.report.createMany({ data: reportRows });

  // tags -> 50 (3. seviye Altın: Etiket Ustası)
  const tagRows = memeIds.slice(0, 50).map((memeId, idx) => ({
    id: randomUUID(),
    memeId,
    userId: admin.id,
    tagName: `test_badge_dummy_${idx + 1}`,
    status: 'APPROVED',
  }));
  await prisma.suggestedTag.createMany({ data: tagRows });

  const detectiveReqId = randomUUID();
  await prisma.detectiveRequest.create({
    data: {
      id: detectiveReqId,
      userId: admin.id,
      title: `${MARKER} Dedektif`,
      description: MARKER,
      status: 'SOLVED',
    },
  });

  // detective -> 15 (3. seviye Altın: Başdedektif)
  const suggestionRows = Array.from({ length: 15 }, (_, idx) => ({
    id: randomUUID(),
    requestId: detectiveReqId,
    userId: admin.id,
    memeUrl: `https://picsum.photos/seed/badge-det-${idx + 1}/400/400`,
    comment: MARKER,
    isCorrect: true,
  }));
  await prisma.detectiveSuggestion.createMany({ data: suggestionRows });

  console.log(
    `Başarılı: @${admin.username} hesabına her seviyeden rozet eklendi (2 Elmas [100 meme, 50 rapor], 2 Altın [50 etiket, 15 dedektif], 1 Gümüş [25 puan], 1 Bronz [10 kayıt]).`,
  );
}

async function main() {
  const command = process.argv[2] || 'seed';
  if (command === 'seed') {
    await seed();
  } else if (command === 'clean') {
    await clean();
  } else {
    console.error('Kullanım: node scripts/seed-admin-badges.js [seed|clean]');
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error('Beklenmeyen hata:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
