'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { setAccessToken, setAuthFailureHandler } from '../api/index';
import { authApi } from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const clearSession = useCallback(() => {
        setAccessToken(null);
        setUser(null);
    }, []);

    useEffect(() => {
        setAuthFailureHandler(clearSession);
        return () => setAuthFailureHandler(null);
    }, [clearSession]);

    const initAuth = useCallback(async () => {
        setLoading(true);
        try {
            const res = await authApi.refresh();
            const token = res.data?.data?.accessToken;
            const nextUser = res.data?.data?.user;
            if (token && nextUser) {
                setAccessToken(token);
                setUser(nextUser);
            } else {
                clearSession();
            }
        } catch {
            clearSession();
        } finally {
            setLoading(false);
        }
    }, [clearSession]);

    useEffect(() => {
        initAuth();
    }, [initAuth]);

    const signUp = useCallback(async (payload) => {
        const res = await authApi.signUp(payload);
        const { accessToken, user: nextUser } = res.data.data;
        setAccessToken(accessToken);
        setUser(nextUser);
        return nextUser;
    }, []);

    const signIn = useCallback(async (payload) => {
        const res = await authApi.signIn(payload);
        const { accessToken, user: nextUser } = res.data.data;
        setAccessToken(accessToken);
        setUser(nextUser);
        return nextUser;
    }, []);

    const signOut = useCallback(async () => {
        try {
            await authApi.signOut();
        } finally {
            clearSession();
        }
    }, [clearSession]);

    const forgotPassword = useCallback(async (payload) => {
        const res = await authApi.forgotPassword(payload);
        return res.data;
    }, []);

    const resetPassword = useCallback(async (payload) => {
        const res = await authApi.resetPassword(payload);
        return res.data;
    }, []);

    const refreshUser = useCallback(async () => {
        const res = await authApi.getMe();
        const nextUser = res.data?.data?.user || null;
        setUser(nextUser);
        return nextUser;
    }, []);

    const updateProfile = useCallback(async (payload) => {
        const res = await authApi.updateMe(payload);
        const nextUser = res.data?.data?.user;
        if (nextUser) setUser(nextUser);
        return res.data;
    }, []);

    const changePassword = useCallback(
        async (payload) => {
            const res = await authApi.changePassword(payload);
            clearSession();
            return res.data;
        },
        [clearSession]
    );

    const sendVerificationOtp = useCallback(async () => {
        const res = await authApi.sendVerificationOtp();
        return res.data;
    }, []);

    const verifyEmailOtp = useCallback(async (payload) => {
        const res = await authApi.verifyEmailOtp(payload);
        const nextUser = res.data?.data?.user;
        if (nextUser) setUser(nextUser);
        return res.data;
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                isAuthenticated: Boolean(user),
                api,
                signUp,
                signIn,
                signOut,
                forgotPassword,
                resetPassword,
                refreshUser,
                updateProfile,
                changePassword,
                sendVerificationOtp,
                verifyEmailOtp,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error('useAuth must be used inside an AuthProvider');
    }
    return ctx;
}