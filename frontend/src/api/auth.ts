import api from './index';

export interface SignUpPayload {
    username: string;
    name: string;
    email: string;
    password: string;
    mobile: string;
    school: string;
    department: string;
}

export interface SignInPayload {
    identifier: string;
    password: string;
}

export interface ForgotPasswordPayload {
    email: string;
}

export interface ResetPasswordPayload {
    email: string;
    otp: string;
    newPassword: string;
}

export interface UpdateProfilePayload {
    name?: string;
    mobile?: string;
    school?: string;
    department?: string;
}

export interface ChangePasswordPayload {
    currentPassword: string;
    newPassword: string;
}

export interface VerifyEmailOtpPayload {
    otp: string;
}

export const authApi = {
    signUp: (payload: SignUpPayload) => api.post('/users/signup', payload),
    signIn: (payload: SignInPayload) => api.post('/users/signin', payload),
    refresh: () => api.post('/users/refresh'),
    signOut: () => api.post('/users/signout'),
    forgotPassword: (payload: ForgotPasswordPayload) => api.post('/users/forgot-password', payload),
    resetPassword: (payload: ResetPasswordPayload) => api.post('/users/reset-password', payload),
    getMe: () => api.get('/users/me'),
    updateMe: (payload: UpdateProfilePayload) => api.patch('/users/me', payload),
    changePassword: (payload: ChangePasswordPayload) => api.post('/users/change-password', payload),
    sendVerificationOtp: () => api.post('/users/send-verification-otp'),
    verifyEmailOtp: (payload: VerifyEmailOtpPayload) => api.post('/users/verify-email-otp', payload),
};