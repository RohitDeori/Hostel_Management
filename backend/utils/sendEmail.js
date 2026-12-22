import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

const getTransporter = () => {
    if (transporter) return transporter;

    if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
        return null;
    }

    transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: Number(env.SMTP_PORT || 587),
        secure: env.SMTP_SECURE === 'true' || Number(env.SMTP_PORT) === 465,
        auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
        },
    });

    return transporter;
};

export const sendEmail = async ({ to, subject, text, html }) => {
    const mailer = getTransporter();

    if (!mailer) {
        if (env.NODE_ENV !== 'production') {
            console.info(`[DEV MAIL FALLBACK] To: ${to} | Subject: ${subject}\n${text}`);
        }
        return { delivered: false, reason: 'SMTP_NOT_CONFIGURED' };
    }

    await mailer.sendMail({
        from: env.MAIL_FROM || env.SMTP_USER,
        to,
        subject,
        text,
        html,
    });

    return { delivered: true };
};