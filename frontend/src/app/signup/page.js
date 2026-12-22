'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

const TEZU_SCHOOL_OPTIONS = [
    'School of Sciences (formerly School of Science & Technology)',
    'School of Engineering',
    'School of Humanities and Social Sciences',
    'School of Management Sciences',
];

export default function SignUpPage() {
    const { signUp } = useAuth();
    const router = useRouter();

    const [form, setForm] = useState({
        username: '',
        name: '',
        email: '',
        password: '',
        mobile: '',
        school: TEZU_SCHOOL_OPTIONS[1],
        department: '',
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await signUp(form);
            router.replace('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Sign up failed');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
            <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
                <div className="mb-6 text-center">
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                        Tezpur University
                    </p>
                    <h1 className="mt-1 text-2xl font-bold text-slate-900">
                        Create Student Account
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Register with your @tezu.ac.in email for hostel portal access
                    </p>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                    >
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="username"
                                className="block text-sm font-medium text-slate-700"
                            >
                                Username
                            </label>
                            <input
                                id="username"
                                type="text"
                                autoComplete="username"
                                required
                                placeholder="student_01"
                                value={form.username}
                                onChange={handleChange('username')}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="name"
                                className="block text-sm font-medium text-slate-700"
                            >
                                Full Name
                            </label>
                            <input
                                id="name"
                                type="text"
                                autoComplete="name"
                                required
                                placeholder="Full name"
                                value={form.name}
                                onChange={handleChange('name')}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="email"
                                className="block text-sm font-medium text-slate-700"
                            >
                                University Email (@tezu.ac.in)
                            </label>
                            <input
                                id="email"
                                type="email"
                                autoComplete="email"
                                required
                                placeholder="name@tezu.ac.in"
                                value={form.email}
                                onChange={handleChange('email')}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="mobile"
                                className="block text-sm font-medium text-slate-700"
                            >
                                Mobile Number
                            </label>
                            <input
                                id="mobile"
                                type="tel"
                                autoComplete="tel"
                                required
                                placeholder="+919876543210"
                                value={form.mobile}
                                onChange={handleChange('mobile')}
                                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="password"
                            className="block text-sm font-medium text-slate-700"
                        >
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            autoComplete="new-password"
                            required
                            placeholder="8+ chars, upper, lower, number, symbol"
                            value={form.password}
                            onChange={handleChange('password')}
                            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="school"
                            className="block text-sm font-medium text-slate-700"
                        >
                            School
                        </label>
                        <select
                            id="school"
                            value={form.school}
                            onChange={handleChange('school')}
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
                            htmlFor="department"
                            className="block text-sm font-medium text-slate-700"
                        >
                            Department
                        </label>
                        <input
                            id="department"
                            type="text"
                            required
                            placeholder="Electronics and Communication Engineering"
                            value={form.department}
                            onChange={handleChange('department')}
                            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {submitting ? 'Creating account...' : 'Create Account'}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-600">
                    Already have an account?{' '}
                    <Link
                        href="/login"
                        className="font-semibold text-indigo-600 hover:text-indigo-500"
                    >
                        Sign In
                    </Link>
                </p>
            </div>
        </main>
    );
}