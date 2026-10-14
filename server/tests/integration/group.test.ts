import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';
import { resetMockStore } from '../mockDb.js';

describe('Group Integration Tests', () => {
  beforeEach(() => {
    resetMockStore();
  });

  async function createTestUser(email: string, name: string) {
    const res = await request(app).post('/api/auth/register').send({
      email,
      name,
      password: 'Password123!',
    });
    return { token: res.body.data.accessToken, user: res.body.data.user };
  }

  it('should allow user to create group and automatically become ADMIN', async () => {
    const { token } = await createTestUser('admin@test.com', 'Admin User');

    const res = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Weekend Getaway',
        description: 'Road trip to mountains',
        currency: 'INR',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Weekend Getaway');
    expect(res.body.data.members[0].role).toBe('ADMIN');
  });

  it('should list only groups the user belongs to', async () => {
    const user1 = await createTestUser('u1@test.com', 'User 1');
    const user2 = await createTestUser('u2@test.com', 'User 2');

    // User 1 creates a group
    await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ name: 'Group 1' });

    // User 2 creates a group
    await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${user2.token}`)
      .send({ name: 'Group 2' });

    // User 1 queries groups
    const res1 = await request(app)
      .get('/api/groups')
      .set('Authorization', `Bearer ${user1.token}`);

    expect(res1.status).toBe(200);
    expect(res1.body.data).toHaveLength(1);
    expect(res1.body.data[0].name).toBe('Group 1');
  });

  it('should return 403 Forbidden when non-member attempts to view group', async () => {
    const user1 = await createTestUser('owner@test.com', 'Group Owner');
    const user2 = await createTestUser('intruder@test.com', 'Intruder');

    // User 1 creates group
    const grpRes = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ name: 'Private Circle' });

    const groupId = grpRes.body.data.id;

    // User 2 attempts to fetch details
    const res = await request(app)
      .get(`/api/groups/${groupId}`)
      .set('Authorization', `Bearer ${user2.token}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('should allow admin to add member by email', async () => {
    const admin = await createTestUser('boss@test.com', 'Boss');
    const member = await createTestUser('member@test.com', 'Team Member');

    const grpRes = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Dev Team' });

    const groupId = grpRes.body.data.id;

    const addRes = await request(app)
      .post(`/api/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: 'member@test.com', role: 'MEMBER' });

    expect(addRes.status).toBe(201);
    expect(addRes.body.success).toBe(true);

    // Now member should be able to view group
    const viewRes = await request(app)
      .get(`/api/groups/${groupId}`)
      .set('Authorization', `Bearer ${member.token}`);

    expect(viewRes.status).toBe(200);
    expect(viewRes.body.success).toBe(true);
  });

  it('should allow user to join group via invite code', async () => {
    const admin = await createTestUser('admin2@test.com', 'Admin 2');
    const joinee = await createTestUser('joinee@test.com', 'Joinee');

    const grpRes = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Invite Group' });

    const inviteCode = grpRes.body.data.inviteCode;

    const joinRes = await request(app)
      .post('/api/groups/join')
      .set('Authorization', `Bearer ${joinee.token}`)
      .send({ inviteCode });

    expect(joinRes.status).toBe(200);
    expect(joinRes.body.success).toBe(true);
  });
});
