import { describe, it, expect, beforeAll } from 'vitest';
import {
  generateOtp,
  hashOtp,
  verifyOtpHash,
} from '../lib/auth/otp';

beforeAll(() => {
  process.env.OTP_HMAC_SECRET =
    'test-only-secret-for-otp-unit-tests';
});

describe('OTP generation', () => {
  it('should generate exactly six digits', () => {
    const otp = generateOtp();

    expect(otp).toMatch(/^\d{6}$/);
  });

  it('should generate a string', () => {
    const otp = generateOtp();

    expect(typeof otp).toBe('string');
  });
});

describe('OTP hashing', () => {
  it('should generate a 64-character hexadecimal hash', () => {
    const hash = hashOtp('123456');

    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('should generate the same hash for the same OTP and secret', () => {
    const firstHash = hashOtp('123456');
    const secondHash = hashOtp('123456');

    expect(firstHash).toBe(secondHash);
  });

  it('should generate different hashes for different OTPs', () => {
    const firstHash = hashOtp('123456');
    const secondHash = hashOtp('654321');

    expect(firstHash).not.toBe(secondHash);
  });
});

describe('OTP verification', () => {
  it('should accept the correct OTP', () => {
    const otp = '123456';
    const hash = hashOtp(otp);

    expect(verifyOtpHash(otp, hash)).toBe(true);
  });

  it('should reject an incorrect OTP', () => {
    const hash = hashOtp('123456');

    expect(verifyOtpHash('654321', hash)).toBe(false);
  });

  it('should reject an OTP with fewer than six digits', () => {
    const hash = hashOtp('123456');

    expect(verifyOtpHash('12345', hash)).toBe(false);
  });

  it('should reject an OTP containing letters', () => {
    const hash = hashOtp('123456');

    expect(verifyOtpHash('12AB56', hash)).toBe(false);
  });

  it('should reject an invalid stored hash', () => {
    expect(verifyOtpHash('123456', 'invalid-hash')).toBe(false);
  });
});