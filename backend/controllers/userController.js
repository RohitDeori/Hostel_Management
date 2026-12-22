import crypto from 'node:crypto';
import { z } from 'zod';
import User, { TEZU_SCHOOLS } from '../models/User.js';
import redis from '../config/redis.js';
import { env } from '../config/env.js';
import {
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken,
} from '../utils/generateToken.js';

const EMAIL_REGEX = /^[a-z0-9._%+-]+@([a-z0-9-]+\.)*tezu\.ac\.in$/i;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,30}$/;
const MOBILE_REGEX = /^\+?[1-9]\d{7,14}$/;

const STRONG_PASSWORD_SCHEMA = z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters')
    .refine((val) => /[a-z]/.test(val), 'Password must include at least one lowercase letter')
    .refine((val) => /[A-Z]/.test(val), 'Password must include at least one uppercase letter')
    .refine((val) => /\d/.test(val), 'Password must include at least one number')
    .refine(
        (val) => /[^A-Za-z0-9]/.test(val),
        'Password must include at least one special character'
    );

export const signUpSchema = z.object({
    body: z.object({
        username: z
            .string()
            .trim()
            .min(3, 'Username must be at least 3 characters')
            .max(30, 'Username must be at most 30 characters')
            .regex(
                USERNAME_REGEX,
                'Username can only contain letters, numbers, dots, underscores, or hyphens'
            ),
        name: z.string().trim().min(2, 'Name is too short').max(100),
        email: z
            .string()
            .trim()
            .toLowerCase()
            .email('Invalid email format')
            .regex(EMAIL_REGEX, 'Email must be a valid tezu.ac.in address'),
        password: STRONG_PASSWORD_SCHEMA,
        mobile: z
            .string()
            .trim()
            .transform((val) => val.replace(/[\s-]/g, ''))
            .refine((val) => MOBILE_REGEX.test(val), 'Invalid mobile number (8 to 15 digits)'),
        school: z.enum(TEZU_SCHOOLS, {
            errorMap: () => ({ message: 'Select a valid Tezpur University school' }),
        }),
        department: z.string().trim().min(2, 'Department name is required').max(120),
    }),
});

export const signInSchema = z.object({
    body: z.object({
        identifier: z.string().trim().min(3, 'Email or username is required'),
        password: z.string().min(1, 'Password is required'),
    }),
});

export const updateProfileSchema = z.object({
    body: z
        .object({
            name: z.string().trim().min(2, 'Name is too short').max(100).optional(),
            mobile: z
                .string()
                .trim()
                .transform((val) => val.replace(/[\s-]/g, ''))
                .refine((val) => MOBILE_REGEX.test(val), 'Invalid mobile number (8 to 15 digits)')
                .optional(),
            school: z
                .enum(TEZU_SCHOOLS, {
                    errorMap: () => ({ message: 'Select a valid Tezpur University school' }),
                })
                .optional(),
            department: z.string().trim().min(2, 'Department name is required').max(120).optional(),
        })
        .refine((data) => Object.keys(data).length > 0, {
            message: 'At least one profile field must be provided',
        }),
});

export const changePasswordSchema = z.object({
    body: z
        .object({
            currentPassword: z.string().min(1, 'Current password is required'),
            newPassword: STRONG_PASSWORD_SCHEMA,
        })
        .refine((data) => data.currentPassword !== data.newPassword, {
            path: ['newPassword'],
            message: 'New password must be different from current password',
        }),
});

export const verifyOtpSchema = z.object({
    body: z.object({
        otp: z
            .string()
            .trim()
            .regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
    }),
});

const REFRESH_TTL = 7 * 24 * 60 * 60;
const COOKIE_PATH = '/api/v1/users';

const OTP_TTL_SECONDS = 10 * 60;
const OTP_COOLDOWN_SECONDS = 60;
const MAX_OTP_ATTEMPTS = 5;

const refreshCookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: COOKIE_PATH,
};

const attachRefreshCookie = (res, token) => {
    res.cookie('refreshToken', token, {
        ...refreshCookieOptions,
        maxAge: REFRESH_TTL * 1000,
    });
};

const formatUserResponse = (user) => ({
    id: user._id,
    username: user.username,
    name: user.name,
    email: user.email,
    profession: user.profession,
    mobile: user.mobile,
    school: user.school,
    department: user.department,
    isEmailVerified: Boolean(user.isEmailVerified),
    lastLoginAt: user.lastLoginAt,
});

import nodemailer from 'nodemailer';

let otpTransporter = null;

const getOtpTransporter = () => {
    if (otpTransporter) return otpTransporter;

    if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
        return null;
    }

    otpTransporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: Number(env.SMTP_PORT || 587),
        secure: env.SMTP_SECURE === 'true' || Number(env.SMTP_PORT) === 465,
        auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
        },
    });

    return otpTransporter;
};

// Replace with your real email transport (e.g. Nodemailer) in production
const sendOtpEmail = async ({ email, otp, purpose }) => {
    const subject = `${purpose} OTP — Tezpur University Hostel Portal`;
    const text = `Your 6-digit ${purpose.toLowerCase()} OTP is ${otp}. It expires in 10 minutes.`;
    const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #0f172a;">
            <h2 style="margin-bottom: 8px;">Tezpur University Hostel Portal</h2>
            <p style="margin: 0 0 12px;">Your 6-digit <strong>${purpose}</strong> OTP is:</p>
            <div style="font-size: 24px; font-weight: bold; letter-spacing: 4px; margin: 12px 0;">
                ${otp}
            </div>
            <p style="margin: 0; font-size: 13px; color: #475569;">
                This OTP expires in <strong>10 minutes</strong>. If you did not request this, ignore this email.
            </p>
        </div>
    `;

    const transporter = getOtpTransporter();
    if (!transporter) {
        if (env.NODE_ENV !== 'production') {
            console.info(`[DEV MAIL] ${purpose} OTP for ${email}: ${otp} (expires in 10m)`);
        }
        return;
    }

    await transporter.sendMail({
        from: env.MAIL_FROM || env.SMTP_USER,
        to: email,
        subject,
        text,
        html,
    });
};

const hashOtp = (otp) => crypto.createHash('sha256').update(otp).digest('hex');

const revokeAllUserRefreshTokens = async (userId) => {
    let cursor = '0';
    const pattern = `refresh:${userId.toString()}:*`;
    do {
        const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
        cursor = nextCursor;
        if (keys.length > 0) {
            await redis.del(...keys);
        }
    } while (cursor !== '0');
};

const issueVerificationOtp = async (user) => {
    if (user.isEmailVerified) {
        return { sent: false, reason: 'ALREADY_VERIFIED' };
    }

    const cooldownKey = `verify:email:cooldown:${user._id}`;
    const onCooldown = await redis.get(cooldownKey);
    if (onCooldown) {
        return { sent: false, reason: 'COOLDOWN' };
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const otpKey = `verify:email:${user._id}`;

    await redis.set(
        otpKey,
        JSON.stringify({ codeHash: hashOtp(otp), attempts: 0 }),
        'EX',
        OTP_TTL_SECONDS
    );
    await redis.set(cooldownKey, '1', 'EX', OTP_COOLDOWN_SECONDS);

    await sendOtpEmail({
        email: user.email,
        otp,
        purpose: 'Email Verification',
    });

    return { sent: true };
};

export const signUpUser = async (req, res, next) => {
    try {
        const { username, name, email, password, mobile, school, department } =
            req.validated.body;

        const existingUser = await User.findOne({
            $or: [{ email }, { username }],
        }).lean();

        if (existingUser) {
            const conflictField = existingUser.email === email ? 'Email' : 'Username';
            return res.status(409).json({
                success: false,
                message: `${conflictField} is already registered`,
            });
        }

        // Lock public registration to 'student'; elevated professions require admin provisioning
        const user = await User.create({
            username,
            name,
            email,
            password,
            profession: 'student',
            mobile,
            school,
            department,
        });

        const accessToken = signAccessToken(user);
        const { token: refreshToken, jti } = signRefreshToken(user);

        await redis.set(`refresh:${user._id}:${jti}`, '1', 'EX', REFRESH_TTL);
        attachRefreshCookie(res, refreshToken);

        let verificationOtpSent = false;
        try {
            const otpResult = await issueVerificationOtp(user);
            verificationOtpSent = otpResult.sent;
        } catch (mailErr) {
            if (env.NODE_ENV !== 'production') {
                console.warn('[OTP AUTO-SEND FAILED ON SIGNUP]:', mailErr.message);
            }
        }

        return res.status(201).json({
            success: true,
            message: verificationOtpSent
                ? 'Account registered successfully. Verification OTP sent to your Tezpur University email.'
                : 'Account registered successfully.',
            data: {
                accessToken,
                user: formatUserResponse(user),
                verificationOtpSent,
            },
        });
    } catch (err) {
        if (err.code === 11000) {
            const field = Object.keys(err.keyPattern || {})[0] || 'Field';
            return res.status(409).json({
                success: false,
                message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
            });
        }
        next(err);
    }
};

export const signInUser = async (req, res, next) => {
    try {
        const { identifier, password } = req.validated.body;
        const normalized = identifier.toLowerCase();

        const user = await User.findOne({
            $or: [{ email: normalized }, { username: identifier }],
        }).select('+password');

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        if (!user.isActive) {
            return res.status(403).json({ success: false, message: 'Account is inactive' });
        }

        user.lastLoginAt = new Date();
        await user.save({ validateBeforeSave: false });

        const accessToken = signAccessToken(user);
        const { token: refreshToken, jti } = signRefreshToken(user);

        await redis.set(`refresh:${user._id}:${jti}`, '1', 'EX', REFRESH_TTL);
        attachRefreshCookie(res, refreshToken);

        return res.status(200).json({
            success: true,
            message: 'Signed in successfully',
            data: {
                accessToken,
                user: formatUserResponse(user),
            },
        });
    } catch (err) {
        next(err);
    }
};

export const refreshUserToken = async (req, res, next) => {
    try {
        const token = req.cookies?.refreshToken;
        if (!token) {
            return res.status(401).json({ success: false, message: 'Refresh token missing' });
        }

        const decoded = verifyRefreshToken(token);
        if (decoded.type !== 'refresh' || !decoded.jti) {
            return res.status(401).json({ success: false, message: 'Invalid refresh token' });
        }

        const key = `refresh:${decoded.sub}:${decoded.jti}`;
        const active = await redis.get(key);
        if (!active) {
            return res.status(401).json({ success: false, message: 'Refresh token revoked or expired' });
        }

        await redis.del(key);

        const user = await User.findById(decoded.sub);
        if (!user || !user.isActive) {
            return res.status(401).json({ success: false, message: 'User not authorized' });
        }

        const accessToken = signAccessToken(user);
        const { token: newRefreshToken, jti: newJti } = signRefreshToken(user);

        await redis.set(`refresh:${user._id}:${newJti}`, '1', 'EX', REFRESH_TTL);
        attachRefreshCookie(res, newRefreshToken);

        return res.status(200).json({
            success: true,
            data: {
                accessToken,
                user: formatUserResponse(user),
            },
        });
    } catch {
        return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }
};

export const signOutUser = async (req, res, next) => {
    try {
        const token = req.cookies?.refreshToken;
        if (token) {
            try {
                const decoded = verifyRefreshToken(token);
                if (decoded?.sub && decoded?.jti) {
                    await redis.del(`refresh:${decoded.sub}:${decoded.jti}`);
                }
            } catch {
                // Ignore expired token during sign-out
            }
        }

        res.clearCookie('refreshToken', refreshCookieOptions);
        return res.status(200).json({ success: true, message: 'Signed out successfully' });
    } catch (err) {
        next(err);
    }
};

export const getCurrentUser = async (req, res) => {
    return res.status(200).json({
        success: true,
        data: {
            user: formatUserResponse(req.user),
        },
    });
};

export const updateProfile = async (req, res, next) => {
    try {
        const updates = req.validated.body;

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                user: formatUserResponse(user),
            },
        });
    } catch (err) {
        next(err);
    }
};

export const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.validated.body;

        const user = await User.findById(req.user._id).select('+password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Current password is incorrect' });
        }

        user.password = newPassword;
        await user.save();

        await revokeAllUserRefreshTokens(user._id);
        res.clearCookie('refreshToken', refreshCookieOptions);

        return res.status(200).json({
            success: true,
            message: 'Password changed successfully. Please sign in again on active sessions.',
        });
    } catch (err) {
        next(err);
    }
};

export const sendVerificationOtp = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({ success: false, message: 'Email is already verified' });
        }

        const result = await issueVerificationOtp(user);
        if (!result.sent && result.reason === 'COOLDOWN') {
            return res.status(429).json({
                success: false,
                message: 'Please wait before requesting another verification OTP',
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Verification OTP sent to your Tezpur University email',
        });
    } catch (err) {
        next(err);
    }
};

export const verifyEmailOtp = async (req, res, next) => {
    try {
        const { otp } = req.validated.body;
        const otpKey = `verify:email:${req.user._id}`;
        const raw = await redis.get(otpKey);

        if (!raw) {
            return res.status(400).json({ success: false, message: 'OTP expired or not requested' });
        }

        const record = JSON.parse(raw);
        if (record.attempts >= MAX_OTP_ATTEMPTS) {
            await redis.del(otpKey);
            return res.status(429).json({
                success: false,
                message: 'Too many invalid OTP attempts. Request a new OTP.',
            });
        }

        const isValid = hashOtp(otp) === record.codeHash;
        if (!isValid) {
            const ttl = await redis.ttl(otpKey);
            await redis.set(
                otpKey,
                JSON.stringify({ ...record, attempts: record.attempts + 1 }),
                'EX',
                ttl > 0 ? ttl : OTP_TTL_SECONDS
            );
            return res.status(400).json({ success: false, message: 'Invalid verification OTP' });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: { isEmailVerified: true } },
            { new: true }
        );

        await redis.del(otpKey);
        await redis.del(`verify:email:cooldown:${req.user._id}`);

        return res.status(200).json({
            success: true,
            message: 'Email verified successfully',
            data: {
                user: formatUserResponse(user),
            },
        });
    } catch (err) {
        next(err);
    }
};

export const forgotPasswordSchema = z.object({
    body: z.object({
        email: z
            .string()
            .trim()
            .toLowerCase()
            .email('Valid email is required')
            .regex(EMAIL_REGEX, 'Email must be a valid tezu.ac.in address'),
    }),
});

export const resetPasswordSchema = z.object({
    body: z.object({
        email: z
            .string()
            .trim()
            .toLowerCase()
            .email('Valid email is required')
            .regex(EMAIL_REGEX, 'Email must be a valid tezu.ac.in address'),
        otp: z
            .string()
            .trim()
            .regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
        newPassword: STRONG_PASSWORD_SCHEMA,
    }),
});

export const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.validated.body;
        const genericMessage =
            'If an account exists with that @tezu.ac.in email, a password reset OTP has been sent.';

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(200).json({ success: true, message: genericMessage });
        }

        const cooldownKey = `reset:password:cooldown:${user._id}`;
        const existingCooldown = await redis.get(cooldownKey);
        if (existingCooldown) {
            return res.status(429).json({
                success: false,
                message: 'Please wait before requesting another password reset OTP.',
            });
        }

        const otp = crypto.randomInt(100000, 999999).toString();
        const resetKey = `reset:password:${user._id}`;

        await redis.set(
            resetKey,
            JSON.stringify({ codeHash: hashOtp(otp), attempts: 0 }),
            'EX',
            OTP_TTL_SECONDS
        );
        await redis.set(cooldownKey, '1', 'EX', OTP_COOLDOWN_SECONDS);

        await sendOtpEmail({
            email: user.email,
            otp,
            purpose: 'Password Reset',
        });

        return res.status(200).json({ success: true, message: genericMessage });
    } catch (err) {
        next(err);
    }
};

export const resetPassword = async (req, res, next) => {
    try {
        const { email, otp, newPassword } = req.validated.body;

        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired password reset OTP.',
            });
        }

        const resetKey = `reset:password:${user._id}`;
        const raw = await redis.get(resetKey);
        if (!raw) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired password reset OTP.',
            });
        }

        const record = JSON.parse(raw);
        if (record.attempts >= MAX_OTP_ATTEMPTS) {
            await redis.del(resetKey);
            return res.status(429).json({
                success: false,
                message: 'Too many invalid OTP attempts. Request a new OTP.',
            });
        }

        if (hashOtp(otp) !== record.codeHash) {
            const ttl = await redis.ttl(resetKey);
            await redis.set(
                resetKey,
                JSON.stringify({ ...record, attempts: record.attempts + 1 }),
                'EX',
                ttl > 0 ? ttl : OTP_TTL_SECONDS
            );
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired password reset OTP.',
            });
        }

        user.password = newPassword;
        await user.save();

        await redis.del(resetKey);
        await redis.del(`reset:password:cooldown:${user._id}`);
        await revokeAllUserRefreshTokens(user._id);
        res.clearCookie('refreshToken', refreshCookieOptions);

        return res.status(200).json({
            success: true,
            message: 'Password reset successful. Please sign in with your new password.',
        });
    } catch (err) {
        next(err);
    }
};