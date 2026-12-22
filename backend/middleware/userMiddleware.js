import User from '../models/User.js';
import { verifyAccessToken } from '../utils/generateToken.js';

export const requireAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, message: 'Bearer token required' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = verifyAccessToken(token);

        if (decoded.type !== 'access') {
            return res.status(401).json({ success: false, message: 'Invalid token type' });
        }

        const user = await User.findById(decoded.sub).select('-password');
        if (!user || !user.isActive) {
            return res.status(401).json({ success: false, message: 'User not authorized or inactive' });
        }

        req.user = user;
        next();
    } catch {
        return res.status(401).json({ success: false, message: 'Invalid or expired access token' });
    }
};

export const requireProfession = (...allowedProfessions) => (req, res, next) => {
    if (!req.user || !allowedProfessions.includes(req.user.profession)) {
        return res.status(403).json({
            success: false,
            message: 'Forbidden: insufficient permissions for this profession',
        });
    }
    next();
};