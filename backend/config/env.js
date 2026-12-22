import 'dotenv/config';
import { z } from 'zod';


const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    MONGO_URI: z.string().trim().min(1, 'MONGO_URI is required'),
    REDIS_URL: z.string().trim().min(1, 'REDIS_URL is required'),
    JWT_ACCESS_SECRET: z
        .string()
        .min(16, 'JWT_ACCESS_SECRET must be at least 16 characters long'),
    JWT_REFRESH_SECRET: z
        .string()
        .min(16, 'JWT_REFRESH_SECRET must be at least 16 characters long'),
    JWT_ACCESS_EXPIRES: z.string().trim().min(1).default('15m'),
    JWT_REFRESH_EXPIRES: z.string().trim().min(1).default('7d'),
    CLIENT_ORIGIN: z.string().trim().url('CLIENT_ORIGIN must be a valid URL').default('http://localhost:3000'),
    EXTRA_ORIGINS: z.string().trim().optional().default(''),
    SMTP_HOST: z.string().trim().optional(),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
    SMTP_USER: z.string().trim().optional(),
    SMTP_PASS: z.string().optional(),
    SMTP_SECURE: z.string().trim().optional(),
    MAIL_FROM: z.string().trim().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error('Environment validation failed:');
    for (const issue of parsed.error.issues) {
        const field = issue.path.join('.') || 'env';
        console.error(`  - ${field}: ${issue.message}`);
    }
    process.exit(1);
}

export const env = Object.freeze(parsed.data);