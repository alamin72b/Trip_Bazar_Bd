import 'dotenv/config';

if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL is not configured');
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;


process.env.OTP_HMAC_SECRET =
  'test-only-secret-never-use-in-production';