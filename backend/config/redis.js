import Redis from 'ioredis';
import { env } from './env.js';

if (!env.REDIS_URL) {
    throw new Error('Missing REDIS_URL in environment configuration');
}
const isTls = env.REDIS_URL?.startsWith('rediss://');

const redis = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    connectTimeout: 10000,
    retryStrategy(times) {
        if (times > 10) return null;
        return Math.min(times * 200, 3000);
    },
    ...(isTls ? { tls: { rejectUnauthorized: false } } : {}),
});

redis.on('error', (err) => {
    console.error('[Redis Error]:', err.message);
});

export default redis;