'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '@/context/AuthContext';

const TEZU_SCHOOL_OPTIONS = [
    'School of Sciences (formerly School of Science & Technology)',
    'School of Engineering',
    'School of Humanities and Social Sciences',
    'School of Management Sciences',
];

function DashboardContent() {
    const {
        user,
        loading,
        signOut,
        refreshUser,
        updateProfile,
        changePassword,
        sendVerificationOtp,
        verifyEmailOtp,
    } = useAuth();
    const router = useRouter();

    // Email OTP state
    const [otp, setOtp] = useState('');
    const [otpStatus, setOtpStatus] = useState('');
    const [otpError, setOtpError] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [resending, setResending] = useState(false);

    // Edit Profile state
    const [profileForm, setProfileForm] = useState({
        name: '',
        mobile: '',
        school: TEZU_SCHOOL_OPTIONS[1],
        department: '',
    });
    const [profileStatus, setProfileStatus] = useState('');
    const [profileError, setProfileError] = useState('');
    const [savingProfile, setSavingProfile] = useState(false);

    // Change Password state
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });
    const [passwordStatus, setPasswordStatus] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [changingPassword, setChangingPassword] = useState(false);

    useEffect(() => {
        if (!loading && !user) {
            router.replace('/login');
        }
    }, [loading, user, router]);

    useEffect(() => {
        if (user) {
            setProfileForm({
                name: user.name || '',
                mobile: user.mobile || '',
                school: TEZU_SCHOOL_OPTIONS.includes(user.school)
                    ? user.school
                    : TEZU_SCHOOL_OPTIONS[1],
                department: user.department || '',
            });
        }
    }, [user]);

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setOtpStatus('');
        setOtpError('');
        setVerifying(true);
        try {
            await verifyEmailOtp({ otp: otp.trim() });
            setOtp('');
            setOtpStatus('Email verified successfully.');
            if (typeof refreshUser === 'function') {
                await refreshUser();
            }
        } catch (err) {
            setOtpError(
                err.response?.data?.message || err.message || 'OTP verification failed'
            );
        } finally {
            setVerifying(false);
        }
    };

    const handleResendOtp = async () => {
        setOtpStatus('');
        setOtpError('');
        setResending(true);
        try {
            await sendVerificationOtp();
            setOtpStatus('A new 6-digit verification OTP has been sent.');
        } catch (err) {
            setOtpError(
                err.response?.data?.message || err.message || 'Could not resend OTP'
            );
        } finally {
            setResending(false);
        }
    };

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setProfileStatus('');
        setProfileError('');
        setSavingProfile(true);
        try {
            await updateProfile({
                name: profileForm.name.trim(),
                mobile: profileForm.mobile.trim(),
                school: profileForm.school,
                department: profileForm.department.trim(),
            });
            setProfileStatus('Profile updated successfully.');
        } catch (err) {
            setProfileError(
                err.response?.data?.message || err.message || 'Failed to update profile'
            );
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setPasswordStatus('');
        setPasswordError('');

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setPasswordError('New password and confirmation do not match.');
            return;
        }

        setChangingPassword(true);
        try {
            await changePassword({
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword,
            });
            setPasswordForm({
                currentPassword: '',
                newPassword: '',
                confirmPassword: '',
            });
            setPasswordStatus('Password changed. Signing you out to refresh your session...');
            router.replace('/login');
        } catch (err) {
            setPasswordError(
                err.response?.data?.message || err.message || 'Failed to change password'
            );
        } finally {
            setChangingPassword(false);
        }
    };

    const handleSignOut = async () => {
        await signOut();
        router.replace('/login');
    };

    if (loading || !user) {
        return (
            <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
                <p className="text-sm font-medium text-slate-600">Loading dashboard...</p>
            </main>
        );
    }

    const isVerified = Boolean(user.isEmailVerified ?? user.emailVerified);

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-10">
            <div className="mx-auto max-w-4xl space-y-6">
                <header className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                            Tezpur University Hostel Portal
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900">
                            Welcome, {user.name || user.username}
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            {user.email} · Role:{' '}
                            <span className="font-medium text-slate-700">
                                {user.profession || user.role || 'student'}
                            </span>
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleSignOut}
                        className="self-start rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 sm:self-auto"
                    >
                        Sign Out
                    </button>
                </header>

                {!isVerified && (
                    <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-xs">
                        <h2 className="text-base font-semibold text-amber-900">
                            Verify Your University Email
                        </h2>
                        <p className="mt-1 text-sm text-amber-800">
                            Enter the 6-digit OTP sent to your `@tezu.ac.in` address to activate full
                            hostel portal access.
                        </p>

                        {otpStatus && (
                            <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200">
                                {otpStatus}
                            </p>
                        )}
                        {otpError && (
                            <p
                                role="alert"
                                className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200"
                            >
                                {otpError}
                            </p>
                        )}

                        <form
                            onSubmit={handleVerifyOtp}
                            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center"
                        >
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                required
                                placeholder="6-digit OTP"
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                className="w-full rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-sm tracking-widest text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-48"
                            />
                            <button
                                type="submit"
                                disabled={verifying}
                                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
                            >
                                {verifying ? 'Verifying...' : 'Verify Email'}
                            </button>
                            <button
                                type="button"
                                onClick={handleResendOtp}
                                disabled={resending}
                                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60"
                            >
                                {resending ? 'Sending...' : 'Resend OTP'}
                            </button>
                        </form>
                    </section>
                )}

                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                            School
                        </p>
                        <p className="mt-1.5 text-sm font-semibold text-slate-900">
                            {user.school || 'Not specified'}
                        </p>
                    </div>

                    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                            Department
                        </p>
                        <p className="mt-1.5 text-sm font-semibold text-slate-900">
                            {user.department || 'Not specified'}
                        </p>
                    </div>

                    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                            Email Status
                        </p>
                        <p className="mt-1.5 text-sm font-semibold text-slate-900">
                            {isVerified ? 'Verified' : 'Pending Verification'}
                        </p>
                    </div>
                </section>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                        <h2 className="text-lg font-semibold text-slate-900">Edit Profile</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Update your contact number, school, and department details.
                        </p>

                        {profileStatus && (
                            <p className="mt-4 rounded-lg bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 ring-1 ring-emerald-200">
                                {profileStatus}
                            </p>
                        )}
                        {profileError && (
                            <p
                                role="alert"
                                className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700 ring-1 ring-red-200"
                            >
                                {profileError}
                            </p>
                        )}

                        <form onSubmit={handleProfileSubmit} className="mt-4 space-y-4">
                            <div>
                                <label
                                    htmlFor="profile-name"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Full Name
                                </label>
                                <input
                                    id="profile-name"
                                    type="text"
                                    required
                                    value={profileForm.name}
                                    onChange={(e) =>
                                        setProfileForm((prev) => ({ ...prev, name: e.target.value }))
                                    }
                                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="profile-mobile"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Mobile Number
                                </label>
                                <input
                                    id="profile-mobile"
                                    type="tel"
                                    required
                                    value={profileForm.mobile}
                                    onChange={(e) =>
                                        setProfileForm((prev) => ({
                                            ...prev,
                                            mobile: e.target.value,
                                        }))
                                    }
                                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="profile-school"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    School
                                </label>
                                <select
                                    id="profile-school"
                                    value={profileForm.school}
                                    onChange={(e) =>
                                        setProfileForm((prev) => ({
                                            ...prev,
                                            school: e.target.value,
                                        }))
                                    }
                                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                >
                                    {TEZU_SCHOOL_OPTIONS.map((schoolName) => (
                                        <option key={schoolName} value={schoolName}>
                                            {schoolName}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="profile-department"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Department
                                </label>
                                <input
                                    id="profile-department"
                                    type="text"
                                    required
                                    value={profileForm.department}
                                    onChange={(e) =>
                                        setProfileForm((prev) => ({
                                            ...prev,
                                            department: e.target.value,
                                        }))
                                    }
                                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={savingProfile}
                                className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
                            >
                                {savingProfile ? 'Saving changes...' : 'Save Profile'}
                            </button>
                        </form>
                    </section>

                    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                        <h2 className="text-lg font-semibold text-slate-900">Change Password</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Changing your password clears active sessions and redirects to sign in.
                        </p>

                        {passwordStatus && (
                            <p className="mt-4 rounded-lg bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 ring-1 ring-emerald-200">
                                {passwordStatus}
                            </p>
                        )}
                        {passwordError && (
                            <p
                                role="alert"
                                className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700 ring-1 ring-red-200"
                            >
                                {passwordError}
                            </p>
                        )}

                        <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-4">
                            <div>
                                <label
                                    htmlFor="current-password"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Current Password
                                </label>
                                <input
                                    id="current-password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={passwordForm.currentPassword}
                                    onChange={(e) =>
                                        setPasswordForm((prev) => ({
                                            ...prev,
                                            currentPassword: e.target.value,
                                        }))
                                    }
                                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="new-password"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    New Password
                                </label>
                                <input
                                    id="new-password"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    value={passwordForm.newPassword}
                                    onChange={(e) =>
                                        setPasswordForm((prev) => ({
                                            ...prev,
                                            newPassword: e.target.value,
                                        }))
                                    }
                                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="confirm-password"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Confirm New Password
                                </label>
                                <input
                                    id="confirm-password"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    value={passwordForm.confirmPassword}
                                    onChange={(e) =>
                                        setPasswordForm((prev) => ({
                                            ...prev,
                                            confirmPassword: e.target.value,
                                        }))
                                    }
                                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={changingPassword}
                                className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                            >
                                {changingPassword ? 'Updating password...' : 'Change Password'}
                            </button>
                        </form>
                    </section>
                </div>
            </div>
        </main>
    );
}

export default function DashboardPage() {
    return (
        <AuthProvider>
            <DashboardContent />
        </AuthProvider>
    );
}