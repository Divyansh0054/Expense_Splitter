import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';
import { resetMockStore } from '../mockDb.js';

describe('Expense Integration Tests', () => {
  beforeEach(() => {
    resetMockStore();
  });

  async function setupGroupWithMembers() {
    // Register User 1 (Admin)
    const res1 = await request(app).post('/api/auth/register').send({
      email: 'rahul@test.com',
      name: 'Rahul',
      password: 'Password123!',
    });
    const user1 = { token: res1.body.data.accessToken, user: res1.body.data.user };

    // Register User 2
    const res2 = await request(app).post('/api/auth/register').send({
      email: 'priya@test.com',
      name: 'Priya',
      password: 'Password123!',
    });
    const user2 = { token: res2.body.data.accessToken, user: res2.body.data.user };

    // Create Group
    const grpRes = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ name: 'Road Trip', currency: 'INR' });
    const groupId = grpRes.body.data.id;

    // Add Priya to group
    await request(app)
      .post(`/api/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ email: 'priya@test.com' });

    return { user1, user2, groupId };
  }

  it('should create an expense with EQUAL split between members in transaction', async () => {
    const { user1, user2, groupId } = await setupGroupWithMembers();

    const res = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({
        description: 'Dinner at Beach Shack',
        amount: 300000, // ₹3,000.00
        category: 'FOOD',
        splitType: 'EQUAL',
        paidById: user1.user.id,
        splits: [
          { userId: user1.user.id },
          { userId: user2.user.id },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.amount).toBe(300000);
    expect(res.body.data.splits).toHaveLength(2);
    expect(res.body.data.splits[0].amount).toBe(150000);
    expect(res.body.data.splits[1].amount).toBe(150000);
  });

  it('should update group balances correctly after expense is created', async () => {
    const { user1, user2, groupId } = await setupGroupWithMembers();

    // Rahul pays ₹2,000.00 (200,000 paise) split equally
    await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({
        description: 'Fuel Refill',
        amount: 200000,
        category: 'TRANSPORT',
        splitType: 'EQUAL',
        paidById: user1.user.id,
        splits: [
          { userId: user1.user.id },
          { userId: user2.user.id },
        ],
      });

    // Check balances
    const balRes = await request(app)
      .get(`/api/groups/${groupId}/balances`)
      .set('Authorization', `Bearer ${user1.token}`);

    expect(balRes.status).toBe(200);
    const rahulBal = balRes.body.data.find((b: any) => b.userId === user1.user.id);
    const priyaBal = balRes.body.data.find((b: any) => b.userId === user2.user.id);

    // Rahul paid 200,000, his share is 100,000 -> net balance +100,000
    expect(rahulBal.netBalance).toBe(100000);
    // Priya paid 0, her share is 100,000 -> net balance -100,000
    expect(priyaBal.netBalance).toBe(-100000);
  });

  it('should return simplified debts for group based on expenses', async () => {
    const { user1, user2, groupId } = await setupGroupWithMembers();

    await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({
        description: 'Fuel',
        amount: 200000,
        category: 'TRANSPORT',
        splitType: 'EQUAL',
        paidById: user1.user.id,
        splits: [
          { userId: user1.user.id },
          { userId: user2.user.id },
        ],
      });

    const debtsRes = await request(app)
      .get(`/api/groups/${groupId}/simplified-debts`)
      .set('Authorization', `Bearer ${user1.token}`);

    expect(debtsRes.status).toBe(200);
    expect(debtsRes.body.data).toHaveLength(1);
    expect(debtsRes.body.data[0].from).toBe(user2.user.id);
    expect(debtsRes.body.data[0].to).toBe(user1.user.id);
    expect(debtsRes.body.data[0].amount).toBe(100000);
  });

  it('should reject creating expense if user is not in group (403)', async () => {
    const { groupId } = await setupGroupWithMembers();

    const intruder = await request(app).post('/api/auth/register').send({
      email: 'intruder@test.com',
      name: 'Intruder',
      password: 'Password123!',
    });

    const res = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${intruder.body.data.accessToken}`)
      .send({
        description: 'Illegal Expense',
        amount: 50000,
        category: 'FOOD',
        splitType: 'EQUAL',
        paidById: intruder.body.data.user.id,
        splits: [{ userId: intruder.body.data.user.id }],
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should soft delete expense and exclude it from active list', async () => {
    const { user1, user2, groupId } = await setupGroupWithMembers();

    const expRes = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({
        description: 'Temporary Snacks',
        amount: 50000,
        category: 'FOOD',
        splitType: 'EQUAL',
        paidById: user1.user.id,
        splits: [
          { userId: user1.user.id },
          { userId: user2.user.id },
        ],
      });

    const expenseId = expRes.body.data.id;

    // Delete expense
    const delRes = await request(app)
      .delete(`/api/groups/${groupId}/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${user1.token}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.success).toBe(true);

    // List expenses
    const listRes = await request(app)
      .get(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${user1.token}`);

    expect(listRes.body.data.expenses).toHaveLength(0);
  });
});
