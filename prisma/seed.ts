import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

const DEMO_EMAILS = [
  'admin@grocery.demo',
  'shopper@grocery.demo',
] as const;

async function main() {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.groceryItem.deleteMany();
  await prisma.user.deleteMany({
    where: { email: { in: [...DEMO_EMAILS] } },
  });

  const passwordHash = await bcrypt.hash('DemoPass123', 12);

  const admin = await prisma.user.create({
    data: {
      name: 'Demo Admin',
      email: DEMO_EMAILS[0],
      password: passwordHash,
      role: Role.ADMIN,
    },
    select: { id: true, email: true, role: true },
  });

  const shopper = await prisma.user.create({
    data: {
      name: 'Demo Shopper',
      email: DEMO_EMAILS[1],
      password: passwordHash,
      role: Role.USER,
    },
    select: { id: true, email: true, role: true },
  });

  const itemsSpec = [
    {
      name: 'Organic Bananas',
      description: 'Bunch of ripe bananas',
      price: 2.49,
      imageUrl: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400',
      quantity: 120,
      lowStockThreshold: 15,
    },
    {
      name: 'Whole Milk 1L',
      description: 'Fresh dairy milk',
      price: 3.99,
      imageUrl: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400',
      quantity: 45,
      lowStockThreshold: 10,
    },
    {
      name: 'Sourdough Loaf',
      description: 'Bakery sourdough bread',
      price: 5.5,
      imageUrl: 'https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=400',
      quantity: 8,
      lowStockThreshold: 12,
    },
    {
      name: 'Free-range Eggs (12)',
      description: 'Large brown eggs',
      price: 4.25,
      quantity: 30,
      lowStockThreshold: 10,
    },
  ];

  for (const spec of itemsSpec) {
    const { quantity, lowStockThreshold, ...itemFields } = spec;
    await prisma.$transaction(async (tx) => {
      const item = await tx.groceryItem.create({
        data: {
          name: itemFields.name,
          description: itemFields.description,
          price: itemFields.price,
          imageUrl: itemFields.imageUrl,
        },
      });
      await tx.inventory.create({
        data: {
          itemId: item.id,
          quantity,
          lowStockThreshold,
        },
      });
    });
  }

  console.log('Seed users:', { admin, shopper });
  console.log(`Created ${itemsSpec.length} grocery items with inventory.`);
  console.log('Login (both accounts): email + password DemoPass123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
