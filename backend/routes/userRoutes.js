import { Router } from 'express';
import {
    signUpUser,
    signInUser,
    refreshUserToken,
    signOutUser,
    getCurrentUser,
    updateProfile,
    changePassword,
    sendVerificationOtp,
    verifyEmailOtp,
    forgotPassword,
    resetPassword,
    signUpSchema,
    signInSchema,
    updateProfileSchema,
    changePasswordSchema,
    verifyOtpSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
} from '../controllers/userController.js';
import { requireAuth } from '../middleware/userMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { idempotency } from '../middleware/idempotencyMiddleware.js';
import { authLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

router.post('/signup', authLimiter, idempotency(600), validate(signUpSchema), signUpUser);
router.post('/signin', authLimiter, validate(signInSchema), signInUser);
router.post('/refresh', refreshUserToken);
router.post('/signout', signOutUser);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), resetPassword);
router.get('/me', requireAuth, getCurrentUser);
router.patch('/me', requireAuth, validate(updateProfileSchema), updateProfile);
router.post('/change-password', requireAuth, authLimiter, validate(changePasswordSchema), changePassword);
router.post('/send-verification-otp', requireAuth, authLimiter, sendVerificationOtp);
router.post('/verify-email-otp', requireAuth, authLimiter, validate(verifyOtpSchema), verifyEmailOtp);

export default router;