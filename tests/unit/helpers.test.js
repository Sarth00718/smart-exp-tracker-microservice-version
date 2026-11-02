import { describe, it, expect } from '@jest/globals';

const validateAmount = (amount) => {
  const numAmount = parseFloat(amount);
  if (isNaN(numAmount)) return { valid: false, error: 'Amount must be a valid number' };
  if (numAmount < 0) return { valid: false, error: 'Amount cannot be negative' };
  if (numAmount > 10000000) return { valid: false, error: 'Amount exceeds maximum limit' };
  return { valid: true, value: Math.round(numAmount * 100) / 100 };
};

describe('Unit Test: Amount Validation', () => {
  it('should accept valid positive numbers', () => {
    const res = validateAmount('150.50');
    expect(res.valid).toBe(true);
    expect(res.value).toBe(150.5);
  });

  it('should reject negative amounts', () => {
    const res = validateAmount('-25');
    expect(res.valid).toBe(false);
    expect(res.error).toBe('Amount cannot be negative');
  });

  it('should reject non-numeric strings', () => {
    const res = validateAmount('invalid-currency');
    expect(res.valid).toBe(false);
    expect(res.error).toBe('Amount must be a valid number');
  });
});

