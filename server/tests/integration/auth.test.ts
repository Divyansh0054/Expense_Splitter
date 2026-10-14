import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';
import { resetMockStore } from '../mockDb.js';

describe('Auth Integration Tests', () => {
  beforeEach(() => {
    resetMockStore();
  });

  const demoUser = {
    name: 'Alice Johnson',
    email: 'alice@example.com',
    password: 'Password123!',
  };

  it('should successfully register a new user with valid details', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(demoUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(demoUser.email);
    expect(res.body.data.user.name).toBe(demoUser.name);
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.accessToken).toBeDefined();

    // Check set-cookie header for refreshToken
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies[0]).toContain('refreshToken=');
    expect(cookies[0]).toContain('HttpOnly');
  });

  it('should reject registration if email is already in use (409 Conflict)', async () => {
    // First registration
    await request(app).post('/api/auth/register').send(demoUser);

    // Second registration with same email
    const res = await request(app).post('/api/auth/register').send(demoUser);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('should successfully login with valid credentials', async () => {
    await request(app).post('/api/auth/register').send(demoUser);

    const res = await request(app).post('/api/auth/login').send({
      email: demoUser.email,
      password: demoUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.email).toBe(demoUser.email);
  });

  it('should reject login with wrong password (401 Unauthorized)', async () => {
    await request(app).post('/api/auth/register').send(demoUser);

    const res = await request(app).post('/api/auth/login').send({
      email: demoUser.email,
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('should return current user profile on GET /api/auth/me', async () => {
    const regRes = await request(app).post('/api/auth/register').send(demoUser);
    const token = regRes.body.data.accessToken;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.success).toBe(true);
    expect(meRes.body.data.user.email).toBe(demoUser.email);
  });

  it('should reject GET /api/auth/me without authorization header (401)', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should refresh access token using refresh token cookie', async () => {
    const regRes = await request(app).post('/api/auth/register').send(demoUser);
    const cookies = regRes.headers['set-cookie'];

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookies);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.success).toBe(true);
    expect(refreshRes.body.data.accessToken).toBeDefined();
  });

  it('should clear refresh token cookie on logout', async () => {
    const regRes = await request(app).post('/api/auth/register').send(demoUser);
    const cookies = regRes.headers['set-cookie'];
    const token = regRes.body.data.accessToken;

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .set('Cookie', cookies);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);
  });
});
