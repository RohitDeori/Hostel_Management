"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

export const ROUTES = Object.freeze({
    home: "/",
    login: "/login",
    signup: "/signup",
    dashboard: "/dashboard",
});

export function useAppRouter() {
    const router = useRouter();

    const goTo = useCallback(
        (path, options) => {
            router.push(path, options);
        },
        [router]
    );

    const replaceTo = useCallback(
        (path, options) => {
            router.replace(path, options);
        },
        [router]
    );

    const goToLogin = useCallback(
        (options) => {
            router.replace(ROUTES.login, options);
        },
        [router]
    );

    const goToSignup = useCallback(
        (options) => {
            router.push(ROUTES.signup, options);
        },
        [router]
    );

    const goToDashboard = useCallback(
        (options) => {
            router.replace(ROUTES.dashboard, options);
        },
        [router]
    );

    const goBack = useCallback(() => {
        router.back();
    }, [router]);

    const refresh = useCallback(() => {
        router.refresh();
    }, [router]);

    return {
        routes: ROUTES,
        goTo,
        replaceTo,
        goToLogin,
        goToSignup,
        goToDashboard,
        goBack,
        refresh,
    };
}