import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import redis from './config/redis.js';
import userRoutes from './routes/userRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
const allowedOrigins = [
    env.CLIENT_ORIGIN,
    ...env.EXTRA_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean),
];

app.use(
    cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(null, false);
        },
        credentials: true,
    })
);

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.set('trust proxy', 1);

app.get('/api/v1/health', async (req, res) => {
    let redisStatus = 'down';
    try {
        const pong = await redis.ping();
        if (pong === 'PONG') redisStatus = 'up';
    } catch {
        redisStatus = 'down';
    }

    res.status(200).json({
        success: true,
        status: 'ok',
        services: {
            mongodb: req.app.locals.dbConnected ? 'up' : 'down',
            redis: redisStatus,
        },
    });
});

app.use('/api/v1/users', userRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
    try {
        await connectDB();
        app.locals.dbConnected = true;
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error('Failed to start server:', err.message);
        process.exit(1);
    }
};


startServer();