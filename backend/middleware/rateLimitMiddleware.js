import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import redis from '../config/redis.js';

const getClientIp = (req) => req.ip || req.socket?.remoteAddress || 'unknown-ip';

const createRedisStore = (prefix) =>
    new RedisStore({
        sendCommand: (...args) => redis.call(...args),
        prefix: `rl:${prefix}:`,
    });

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    store: createRedisStore('auth'),
    keyGenerator: (req) => {
        const ip = getClientIp(req);
        const rawId =
            typeof req.body?.identifier === 'string'
                ? req.body.identifier
                : typeof req.body?.email === 'string'
                    ? req.body.email
                    : '';
        const normalizedId = rawId.trim().toLowerCase();
        return normalizedId ? `${ip}:${normalizedId}` : ip;
    },
    message: {
        success: false,
        message: 'Too many authentication attempts. Please try again in 15 minutes.',
    },
});

export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    store: createRedisStore('api'),
    keyGenerator: (req) => getClientIp(req),
    message: {
        success: false,
        message: 'Too many requests. Please slow down and try again shortly.',
    },
});