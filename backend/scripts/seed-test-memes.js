const { PrismaClient } = require('@prisma/client');
const { randomUUID } = require('crypto');

const prisma = new PrismaClient();

const TITLE_PREFIX = '[TEST-BULK] ';
const MARKER_TAG = 'test_bulk_seed';

const DIMENSIONS = [
  [600, 800],
  [600, 600],
  [600, 480],
  [600, 900],
  [600, 520],
  [600, 750],
];

async function seed(count) {
  const user =
    (await prisma.user.findFirst({
      where: { isActive: true, role: { in: ['CEO', 'ADMIN'] } },
      orderBy: { createdAt: 'asc' },
    })) ||
    (await prisma.user.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
    })) ||
    (await prisma.user.findFirst({
      orderBy: { createdAt: 'asc' },
    }));

  if (!user) {
    console.error('Hata: Veritabanında hiç kullanıcı bulunamadı.');
    process.exitCode = 1;
    return;
  }

  const tag = await prisma.tag.upsert({
    where: { name: MARKER_TAG },
    update: {},
    create: { name: MARKER_TAG },
  });

  const now = Date.now();
  const memeRows = [];
  const tagRows = [];

  for (let i = 1; i <= count; i++) {
    const [w, h] = DIMENSIONS[(i - 1) % DIMENSIONS.length];
    const id = randomUUID();
    const padded = String(i).padStart(3, '0');
    const url = `https://picsum.photos/seed/neydio-bulk-${i}/${w}/${h}`;

    memeRows.push({
      id,
      title: `${TITLE_PREFIX}Test Meme #${padded}`,
      mediaUrl: url,
      thumbnailUrl: url,
      mediaType: 'IMAGE',
      aspectRatio: Number((w / h).toFixed(2)),
      uploaderId: user.id,
      status: 'ACTIVE',
      createdAt: new Date(now - i * 1000),
    });

    tagRows.push({
      memeId: id,
      tagId: tag.id,
    });
  }

  const created = await prisma.meme.createMany({ data: memeRows });
  await prisma.memeTag.createMany({ data: tagRows, skipDuplicates: true });

  console.log(
    `Başarılı: ${created.count} adet ACTIVE test memesi eklendi (kullanıcı: @${user.username}).`,
  );
}

async function clean() {
  const deleted = await prisma.meme.deleteMany({
    where: { title: { startsWith: TITLE_PREFIX } },
  });

  await prisma.tag.deleteMany({
    where: {
      name: MARKER_TAG,
      memes: { none: {} },
    },
  });

  console.log(`Temizlendi: ${deleted.count} adet test memesi silindi.`);
}

async function main() {
  const [, , command = 'seed', rawCount = '300'] = process.argv;

  if (command === 'seed') {
    const count = Math.max(1, parseInt(rawCount, 10) || 300);
    await seed(count);
  } else if (command === 'clean') {
    await clean();
  } else {
    console.error('Kullanım: node scripts/seed-test-memes.js [seed [adet]|clean]');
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
