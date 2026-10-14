import { describe, it, expect } from 'vitest';
import {
  formatPaise,
  rupeesToPaise,
  paiseToRupees,
  getBalanceColor,
} from '../utils/money.js';

describe('Frontend Money Utilities', () => {
  it('should format positive paise to Indian Rupee currency format', () => {
    const formatted = formatPaise(100000, 'INR');
    expect(formatted).toContain('1,000.00');
  });

  it('should format negative paise with minus sign', () => {
    const formatted = formatPaise(-50000, 'INR');
    expect(formatted).toContain('-₹500.00');
  });

  it('should convert rupee numbers and strings to exact integer paise', () => {
    expect(rupeesToPaise(100)).toBe(10000);
    expect(rupeesToPaise(12.5)).toBe(1250);
    expect(rupeesToPaise('₹1,250.75')).toBe(125075);
    expect(rupeesToPaise('0.33')).toBe(33);
  });

  it('should convert paise to rupee float', () => {
    expect(paiseToRupees(10000)).toBe(100);
    expect(paiseToRupees(1250)).toBe(12.5);
    expect(paiseToRupees(33)).toBe(0.33);
  });

  it('should return appropriate balance colors', () => {
    expect(getBalanceColor(1000)).toBe('text-emerald-600');
    expect(getBalanceColor(-1000)).toBe('text-rose-600');
    expect(getBalanceColor(0)).toBe('text-slate-500');
  });
});
