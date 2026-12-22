'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
    const { signIn, api } = useAuth();
    const router = useRouter();

    const [mode, setMode] = useState('signin'); // 'signin' | 'forgot' | 'reset'
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');

    // Forgot / Reset password state
    const [resetEmail, setResetEmail] = useState('');
    const [resetOtp, setResetOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [status, setStatus] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const switchMode = (nextMode) => {
        setError('');
        setStatus('');
        const trimmedIdentifier = identifier.trim();
        if (nextMode === 'forgot' && trimmedIdentifier.includes('@tezu.ac.in') && !resetEmail) {
            setResetEmail(trimmedIdentifier);
        }
        setMode(nextMode);
    };

    const handleSignIn = async (e) => {
        e.preventDefault();
        setError('');
        setStatus('');
        setSubmitting(true);
        try {
            await signIn({ identifier: identifier.trim(), password });
            router.replace('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Sign in failed');
        } finally {
            setSubmitting(false);
        }
    };

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        setError('');
        setStatus('');
        setSubmitting(true);
        try {
            const res = await api.post('/users/forgot-password', {
                email: resetEmail.trim(),
            });
            setStatus(
                res.data?.message ||
                'If an account exists, a 6-digit password reset OTP has been sent.'
            );
            setMode('reset');
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Could not send password reset OTP'
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError('');
        setStatus('');

        if (newPassword !== confirmPassword) {
            setError('New password and confirmation do not match.');
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.post('/users/reset-password', {
                email: resetEmail.trim(),
                otp: resetOtp.trim(),
                newPassword,
            });
            setPassword('');
            setResetOtp('');
            setNewPassword('');
            setConfirmPassword('');
            setStatus(
                res.data?.message ||
                'Password reset successful. Sign in with your new password.'
            );
            setMode('signin');
        } catch (err) {
            setError(
                err.response?.data?.message || err.message || 'Password reset failed'
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
                <div className="mb-6 text-center">
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                        Tezpur University
                    </p>
                    <h1 className="mt-1 text-2xl font-bold text-slate-900">
                        {mode === 'signin' && 'Hostel Management Portal'}
                        {mode === 'forgot' && 'Reset Password'}
                        {mode === 'reset' && 'Set New Password'}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        {mode === 'signin' &&
                            'Sign in with your university email or username'}
                        {mode === 'forgot' &&
                            'Enter your @tezu.ac.in email to receive a 6-digit reset OTP'}
                        {mode === 'reset' &&
                            'Enter the 6-digit reset OTP and choose a new password'}
                    </p>
                </div>

                {status && (
                    <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                        {status}
                    </div>
                )}

                {error && (
                    <div
                        role="alert"
                        className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                    >
                        {error}
                    </div>
                )}

                {mode === 'signin' && (
                    <form onSubmit={handleSignIn} className="space-y-4">
                        <div>
                            <label
                                htmlFor="identifier"
                                className="block text-sm font-medium text-slate-700"
                            >
                                Email (@tezu.ac.in) or Username
                            </label>
                            <input
                                id="identifier"
                                type="text"
                                autoComplete="username"
                                required
                                placeholder="student@tezu.ac.in or username"
                                value={identifier}
                                onChange={(e) => setIdentifier(e.target.value)}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <div>
                            <div className="flex items-center justify-between">
                                <label
                                    htmlFor="password"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Password
                                </label>
                                <button
                                    type="button"
                                    onClick={() => switchMode('forgot')}
                                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                                >
                                    Forgot password?
                                </button>
                            </div>
                            <input
                                id="password"
                                type="password"
                                autoComplete="current-password"
                                required
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {submitting ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>
                )}

                {mode === 'forgot' && (
                    <form onSubmit={handleForgotPassword} className="space-y-4">
                        <div>
                            <label
                                htmlFor="reset-email"
                                className="block text-sm font-medium text-slate-700"
                            >
                                University Email (@tezu.ac.in)
                            </label>
                            <input
                                id="reset-email"
                                type="email"
                                autoComplete="email"
                                required
                                placeholder="student@tezu.ac.in"
                                value={resetEmail}
                                onChange={(e) => setResetEmail(e.target.value)}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
                        >
                            {submitting ? 'Sending OTP...' : 'Send Reset OTP'}
                        </button>

                        <div className="flex items-center justify-between text-xs">
                            <button
                                type="button"
                                onClick={() => switchMode('signin')}
                                className="font-semibold text-slate-600 hover:text-slate-900"
                            >
                                Back to Sign In
                            </button>
                            <button
                                type="button"
                                onClick={() => switchMode('reset')}
                                className="font-semibold text-indigo-600 hover:text-indigo-500"
                            >
                                Already have an OTP?
                            </button>
                        </div>
                    </form>
                )}

                {mode === 'reset' && (
                    <form onSubmit={handleResetPassword} className="space-y-4">
                        <div>
                            <label
                                htmlFor="confirm-reset-email"
                                className="block text-sm font-medium text-slate-700"
                            >
                                University Email (@tezu.ac.in)
                            </label>
                            <input
                                id="confirm-reset-email"
                                type="email"
                                required
                                placeholder="student@tezu.ac.in"
                                value={resetEmail}
                                onChange={(e) => setResetEmail(e.target.value)}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="reset-otp"
                                className="block text-sm font-medium text-slate-700"
                            >
                                6-Digit Reset OTP
                            </label>
                            <input
                                id="reset-otp"
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                required
                                placeholder="123456"
                                value={resetOtp}
                                onChange={(e) => setResetOtp(e.target.value)}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm tracking-widest text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="new-reset-password"
                                className="block text-sm font-medium text-slate-700"
                            >
                                New Password
                            </label>
                            <input
                                id="new-reset-password"
                                type="password"
                                autoComplete="new-password"
                                required
                                placeholder="8+ chars, upper, lower, number, symbol"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="confirm-reset-password"
                                className="block text-sm font-medium text-slate-700"
                            >
                                Confirm New Password
                            </label>
                            <input
                                id="confirm-reset-password"
                                type="password"
                                autoComplete="new-password"
                                required
                                placeholder="Re-enter new password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
                        >
                            {submitting ? 'Resetting password...' : 'Reset Password'}
                        </button>

                        <button
                            type="button"
                            onClick={() => switchMode('signin')}
                            className="block w-full text-center text-xs font-semibold text-slate-600 hover:text-slate-900"
                        >
                            Back to Sign In
                        </button>
                    </form>
                )}

                <p className="mt-6 text-center text-sm text-slate-600">
                    Need an account?{' '}
                    <Link
                        href="/signup"
                        className="font-semibold text-indigo-600 hover:text-indigo-500"
                    >
                        Sign Up
                    </Link>
                </p>
            </div>
        </main>
    );
}