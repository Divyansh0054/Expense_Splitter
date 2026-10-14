import { vi } from 'vitest';
import { mockPrisma } from './mockDb.js';

vi.mock('../src/config/prisma.js', () => ({
  prisma: mockPrisma,
}));
