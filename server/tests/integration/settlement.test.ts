import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';
import { resetMockStore } from '../mockDb.js';

describe('Settlement Integration Tests', () => {
  beforeEach(() => {
    resetMockStore();
  });

  async function setupGroupWithExpense() {
    const res1 = await request(app).post('/api/auth/register').send({
      email: 'rahul@test.com',
      name: 'Rahul',
      password: 'Password123!',
    });
    const user1 = { token: res1.body.data.accessToken, user: res1.body.data.user };

    const res2 = await request(app).post('/api/auth/register').send({
      email: 'priya@test.com',
      name: 'Priya',
      password: 'Password123!',
    });
    const user2 = { token: res2.body.data.accessToken, user: res2.body.data.user };

    const grpRes = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ name: 'Dinner Group' });
    const groupId = grpRes.body.data.id;

    await request(app)
      .post(`/api/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ email: 'priya@test.com' });

    // Rahul pays ₹1,000 (100,000 paise) split equally
    await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({
        description: 'Dinner Bill',
        amount: 100000,
        category: 'FOOD',
        splitType: 'EQUAL',
        paidById: user1.user.id,
        splits: [
          { userId: user1.user.id },
          { userId: user2.user.id },
        ],
      });

    return { user1, user2, groupId };
  }

  it('should successfully record a settlement and zero out balances', async () => {
    const { user1, user2, groupId } = await setupGroupWithExpense();

    // Priya owes Rahul ₹500 (50,000 paise). She records settlement payment.
    const settleRes = await request(app)
      .post(`/api/groups/${groupId}/settlements`)
      .set('Authorization', `Bearer ${user2.token}`)
      .send({
        payerId: user2.user.id,
        payeeId: user1.user.id,
        amount: 50000,
        note: 'UPI Payment',
      });

    expect(settleRes.status).toBe(201);
    expect(settleRes.body.success).toBe(true);
    expect(settleRes.body.data.amount).toBe(50000);

    // Verify balances are now zero
    const balRes = await request(app)
      .get(`/api/groups/${groupId}/balances`)
      .set('Authorization', `Bearer ${user1.token}`);

    expect(balRes.status).toBe(200);
    const rahulBal = balRes.body.data.find((b: any) => b.userId === user1.user.id);
    const priyaBal = balRes.body.data.find((b: any) => b.userId === user2.user.id);

    expect(rahulBal.netBalance).toBe(0);
    expect(priyaBal.netBalance).toBe(0);

    // Simplified debts should now be empty
    const debtsRes = await request(app)
      .get(`/api/groups/${groupId}/simplified-debts`)
      .set('Authorization', `Bearer ${user1.token}`);

    expect(debtsRes.body.data).toHaveLength(0);
  });

  it('should reject settlement when payer and payee are the same user', async () => {
    const { user1, groupId } = await setupGroupWithExpense();

    const res = await request(app)
      .post(`/api/groups/${groupId}/settlements`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({
        payerId: user1.user.id,
        payeeId: user1.user.id,
        amount: 5000,
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should record activity log when settlement is recorded', async () => {
    const { user1, user2, groupId } = await setupGroupWithExpense();

    await request(app)
      .post(`/api/groups/${groupId}/settlements`)
      .set('Authorization', `Bearer ${user2.token}`)
      .send({
        payerId: user2.user.id,
        payeeId: user1.user.id,
        amount: 50000,
        note: 'GPay transfer',
      });

    const actRes = await request(app)
      .get(`/api/groups/${groupId}/activity`)
      .set('Authorization', `Bearer ${user1.token}`);

    expect(actRes.status).toBe(200);
    const settlementLog = actRes.body.data.find((a: any) => a.action === 'SETTLEMENT_RECORDED');
    expect(settlementLog).toBeDefined();
    expect(settlementLog.metadata.amount).toBe(50000);
  });
});
