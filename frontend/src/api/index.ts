import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

export const API_BASE_URL: string =
    import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const REFRESH_ENDPOINT = '/users/refresh';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
    _retry?: boolean;
}

interface QueuedRequest {
    resolve: (token: string) => void;
    reject: (err: unknown) => void;
}

const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

let accessToken: string | null = null;
let isRefreshing = false;
let failedQueue: QueuedRequest[] = [];
let onAuthFailure: (() => void) | null = null;

export const setAccessToken = (token: string | null): void => {
    accessToken = token;
};

export const getAccessToken = (): string | null => accessToken;

export const setAuthFailureHandler = (handler: (() => void) | null): void => {
    onAuthFailure = handler;
};

const processQueue = (error: unknown, token: string | null = null): void => {
    failedQueue.forEach(({ resolve, reject }) => {
        if (error || !token) {
            reject(error);
        } else {
            resolve(token);
        }
    });
    failedQueue = [];
};

api.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        if (accessToken && !config.headers?.Authorization) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${accessToken}`;
        }
        return config;
    },
    (error: AxiosError) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const originalRequest = error.config as RetryableRequestConfig | undefined;
        const status = error.response?.status;
        const url = originalRequest?.url || '';

        const isAuthEntryEndpoint =
            url.includes(REFRESH_ENDPOINT) ||
            url.includes('/users/signin') ||
            url.includes('/users/signup');

        if (status !== 401 || !originalRequest || originalRequest._retry || isAuthEntryEndpoint) {
            return Promise.reject(error);
        }

        if (isRefreshing) {
            return new Promise<string>((resolve, reject) => {
                failedQueue.push({ resolve, reject });
            }).then((token) => {
                originalRequest.headers = originalRequest.headers || {};
                originalRequest.headers.Authorization = `Bearer ${token}`;
                return api(originalRequest);
            });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
            const refreshRes = await axios.post(
                `${API_BASE_URL}${REFRESH_ENDPOINT}`,
                {},
                { withCredentials: true }
            );
            const nextToken: string | undefined = refreshRes.data?.data?.accessToken;
            if (!nextToken) {
                throw new Error('No access token returned from refresh');
            }

            setAccessToken(nextToken);
            processQueue(null, nextToken);

            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${nextToken}`;
            return api(originalRequest);
        } catch (refreshError) {
            setAccessToken(null);
            processQueue(refreshError, null);
            if (onAuthFailure) {
                onAuthFailure();
            }
            return Promise.reject(refreshError);
        } finally {
            isRefreshing = false;
        }
    }
);

export default api;