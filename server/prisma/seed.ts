import { PrismaClient, Role, ExpenseCategory, SplitType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Clean existing records in reverse dependency order
  await prisma.activityLog.deleteMany();
  await prisma.settlement.deleteMany();
  await prisma.expenseSplit.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.groupMember.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.group.deleteMany();
  await prisma.user.deleteMany();

  console.log('Cleaned existing records.');

  // 2. Hash passwords
  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 3. Create demo users
  const rahul = await prisma.user.create({
    data: {
      email: 'rahul@splitsmart.dev',
      name: 'Rahul Sharma',
      passwordHash,
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
    },
  });

  const priya = await prisma.user.create({
    data: {
      email: 'priya@splitsmart.dev',
      name: 'Priya Patel',
      passwordHash,
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    },
  });

  const amit = await prisma.user.create({
    data: {
      email: 'amit@splitsmart.dev',
      name: 'Amit Verma',
      passwordHash,
      avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150',
    },
  });

  const sneha = await prisma.user.create({
    data: {
      email: 'sneha@splitsmart.dev',
      name: 'Sneha Rao',
      passwordHash,
      avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
    },
  });

  console.log(`Created 4 demo users.`);

  // 4. Create Group: "Goa Road Trip 2026"
  const goaGroup = await prisma.group.create({
    data: {
      name: 'Goa Road Trip 2026',
      description: 'Annual college reunion and road trip to North Goa',
      currency: 'INR',
      inviteCode: 'GOA-2026-TRIP',
      members: {
        create: [
          { userId: rahul.id, role: Role.ADMIN },
          { userId: priya.id, role: Role.MEMBER },
          { userId: amit.id, role: Role.MEMBER },
          { userId: sneha.id, role: Role.MEMBER },
        ],
      },
    },
  });

  // Group 2: Apartment 402 Flatmates
  const flatGroup = await prisma.group.create({
    data: {
      name: 'Apartment 402 Flatmates',
      description: 'Monthly flat rent, groceries and WiFi bills',
      currency: 'INR',
      inviteCode: 'FLAT-402-BLR',
      members: {
        create: [
          { userId: rahul.id, role: Role.ADMIN },
          { userId: priya.id, role: Role.MEMBER },
        ],
      },
    },
  });

  console.log(`Created 2 groups.`);

  // 5. Create Expenses in "Goa Road Trip 2026"

  // Expense 1: Villa Booking (EQUAL) - ₹12,000 (1,200,000 paise)
  const exp1 = await prisma.expense.create({
    data: {
      groupId: goaGroup.id,
      paidById: rahul.id,
      amount: 1200000,
      description: 'Candolim Beach Villa Booking (3 Nights)',
      category: ExpenseCategory.UTILITIES,
      splitType: SplitType.EQUAL,
      expenseDate: new Date('2026-10-10T14:30:00Z'),
      splits: {
        create: [
          { userId: rahul.id, amount: 300000 },
          { userId: priya.id, amount: 300000 },
          { userId: amit.id, amount: 300000 },
          { userId: sneha.id, amount: 300000 },
        ],
      },
    },
  });

  // Expense 2: Seafood Shack Dinner (EQUAL with remainder test) - ₹4,550.00 (455,000 paise)
  // 455000 / 4 = 113750 each (cleanly divisible)
  const exp2 = await prisma.expense.create({
    data: {
      groupId: goaGroup.id,
      paidById: priya.id,
      amount: 455000,
      description: 'Curlies Shack Seafood Dinner & Drinks',
      category: ExpenseCategory.FOOD,
      splitType: SplitType.EQUAL,
      expenseDate: new Date('2026-10-11T20:45:00Z'),
      splits: {
        create: [
          { userId: rahul.id, amount: 113750 },
          { userId: priya.id, amount: 113750 },
          { userId: amit.id, amount: 113750 },
          { userId: sneha.id, amount: 113750 },
        ],
      },
    },
  });

  // Expense 3: Self-Drive Thar Rental & Fuel (EXACT) - ₹7,800.00 (780,000 paise)
  // Rahul: 200000, Priya: 200000, Amit: 200000, Sneha: 180000
  const exp3 = await prisma.expense.create({
    data: {
      groupId: goaGroup.id,
      paidById: amit.id,
      amount: 780000,
      description: 'Mahindra Thar Rental + Highway Tolls + Fuel',
      category: ExpenseCategory.TRANSPORT,
      splitType: SplitType.EXACT,
      expenseDate: new Date('2026-10-12T11:15:00Z'),
      splits: {
        create: [
          { userId: rahul.id, amount: 200000 },
          { userId: priya.id, amount: 200000 },
          { userId: amit.id, amount: 200000 },
          { userId: sneha.id, amount: 180000 },
        ],
      },
    },
  });

  // Expense 4: Scuba Diving & Water Sports (PERCENTAGE) - ₹10,000.00 (1,000,000 paise)
  // Rahul: 30% (300000), Priya: 30% (300000), Amit: 20% (200000), Sneha: 20% (200000)
  const exp4 = await prisma.expense.create({
    data: {
      groupId: goaGroup.id,
      paidById: sneha.id,
      amount: 1000000,
      description: 'Grand Island Scuba Diving & Jet Ski Package',
      category: ExpenseCategory.ENTERTAINMENT,
      splitType: SplitType.PERCENTAGE,
      expenseDate: new Date('2026-10-13T09:00:00Z'),
      splits: {
        create: [
          { userId: rahul.id, amount: 300000, percentage: 30 },
          { userId: priya.id, amount: 300000, percentage: 30 },
          { userId: amit.id, amount: 200000, percentage: 20 },
          { userId: sneha.id, amount: 200000, percentage: 20 },
        ],
      },
    },
  });

  // Expense 5: Supermarket Grocery Run (SHARES) - ₹2,500.00 (250,000 paise)
  // Rahul: 2 shares (100000), Priya: 2 shares (100000), Amit: 1 share (50000) -> Total 5 shares
  const exp5 = await prisma.expense.create({
    data: {
      groupId: goaGroup.id,
      paidById: rahul.id,
      amount: 250000,
      description: 'Supermarket Snacks, Fruit Juices & Water Gallons',
      category: ExpenseCategory.SHOPPING,
      splitType: SplitType.SHARES,
      expenseDate: new Date('2026-10-13T17:30:00Z'),
      splits: {
        create: [
          { userId: rahul.id, amount: 100000, shares: 2 },
          { userId: priya.id, amount: 100000, shares: 2 },
          { userId: amit.id, amount: 50000, shares: 1 },
        ],
      },
    },
  });

  // 6. Record Settlement
  const settlement1 = await prisma.settlement.create({
    data: {
      groupId: goaGroup.id,
      payerId: priya.id,
      payeeId: rahul.id,
      amount: 150000, // ₹1,500.00
      note: 'UPI Payment - Settle part of villa advance',
      settledAt: new Date('2026-10-14T10:00:00Z'),
    },
  });

  // 7. Seed Activity Logs
  const activities = [
    {
      groupId: goaGroup.id,
      userId: rahul.id,
      action: 'GROUP_CREATED',
      metadata: { groupName: goaGroup.name },
    },
    {
      groupId: goaGroup.id,
      userId: rahul.id,
      action: 'EXPENSE_ADDED',
      metadata: { description: exp1.description, amount: exp1.amount },
    },
    {
      groupId: goaGroup.id,
      userId: priya.id,
      action: 'EXPENSE_ADDED',
      metadata: { description: exp2.description, amount: exp2.amount },
    },
    {
      groupId: goaGroup.id,
      userId: amit.id,
      action: 'EXPENSE_ADDED',
      metadata: { description: exp3.description, amount: exp3.amount },
    },
    {
      groupId: goaGroup.id,
      userId: sneha.id,
      action: 'EXPENSE_ADDED',
      metadata: { description: exp4.description, amount: exp4.amount },
    },
    {
      groupId: goaGroup.id,
      userId: rahul.id,
      action: 'EXPENSE_ADDED',
      metadata: { description: exp5.description, amount: exp5.amount },
    },
    {
      groupId: goaGroup.id,
      userId: priya.id,
      action: 'SETTLEMENT_RECORDED',
      metadata: {
        payerName: priya.name,
        payeeName: rahul.name,
        amount: settlement1.amount,
      },
    },
  ];

  for (const act of activities) {
    await prisma.activityLog.create({ data: act });
  }

  console.log('✅ Seed completed successfully!');
  console.log('----------------------------------------------------');
  console.log('Demo Credentials:');
  console.log('1) rahul@splitsmart.dev / Password123! (Admin)');
  console.log('2) priya@splitsmart.dev / Password123!');
  console.log('3) amit@splitsmart.dev  / Password123!');
  console.log('4) sneha@splitsmart.dev / Password123!');
  console.log('----------------------------------------------------');
}

main()
  .catch((e) => {
    console.error('Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
