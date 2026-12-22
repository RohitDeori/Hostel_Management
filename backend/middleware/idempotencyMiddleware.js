import redis from '../config/redis.js';

export const idempotency = (ttlSeconds = 600) => async (req, res, next) => {
    const key = req.header('Idempotency-Key');
    if (!key) return next();

    const redisKey = `idempotency:${req.method}:${req.originalUrl}:${key}`;

    try {
        const existing = await redis.get(redisKey);
        if (existing) {
            const parsed = JSON.parse(existing);
            if (parsed.status === 'processing') {
                return res.status(409).json({
                    success: false,
                    message: 'Request with this Idempotency-Key is already in progress',
                });
            }
            return res
                .status(parsed.statusCode)
                .set('X-Idempotent-Replay', 'true')
                .json(parsed.body);
        }

        const acquired = await redis.set(
            redisKey,
            JSON.stringify({ status: 'processing' }),
            'EX',
            ttlSeconds,
            'NX'
        );

        if (!acquired) {
            return res.status(409).json({
                success: false,
                message: 'Concurrent request with same Idempotency-Key detected',
            });
        }

        const originalJson = res.json.bind(res);
        res.json = async (body) => {
            try {
                await redis.set(
                    redisKey,
                    JSON.stringify({
                        status: 'completed',
                        statusCode: res.statusCode,
                        body,
                    }),
                    'EX',
                    ttlSeconds
                );
            } catch (err) {
                console.error('Idempotency cache write failed:', err.message);
            }
            return originalJson(body);
        };

        next();
    } catch (err) {
        next(err);
    }
};