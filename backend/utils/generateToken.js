import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

export const signAccessToken = (user) =>
    jwt.sign(
        {
            sub: user._id.toString(),
            username: user.username,
            profession: user.profession,
            type: 'access',
        },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m' }
    );

export const signRefreshToken = (user) => {
    const jti = uuidv4();
    const token = jwt.sign(
        {
            sub: user._id.toString(),
            profession: user.profession,
            jti,
            type: 'refresh',
        },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
    );
    return { token, jti };
};

export const verifyAccessToken = (token) =>
    jwt.verify(token, process.env.JWT_ACCESS_SECRET);

export const verifyRefreshToken = (token) =>
    jwt.verify(token, process.env.JWT_REFRESH_SECRET);