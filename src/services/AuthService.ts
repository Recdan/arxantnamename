const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
const AUTH_TOKEN_KEY = 'authToken';

type ApiPayload<T> = {
    success?: boolean;
    data?: T;
    error?: string;
    message?: string;
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
        },
        credentials: 'include',
    });

    const payload: ApiPayload<T> = await response.json().catch(() => ({} as ApiPayload<T>));

    if (!response.ok || payload.success === false) {
        throw new Error(payload.error || payload.message || 'Не удалось выполнить запрос');
    }

    if (payload.data !== undefined) {
        return payload.data;
    }

    return payload as unknown as T;
}

const storeToken = (token?: string) => {
    if (!token) return;
    try {
        window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } catch (error) {
        console.warn('Не удалось сохранить токен авторизации:', error);
    }
};

const clearToken = () => {
    try {
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {
        /* ignore */
    }
};

export const AuthService = {
    async login(email: string, password: string) {
        const result = await request<{ token?: string; user?: any }>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });

        storeToken(result?.token);
        return result?.user ?? result;
    },

    async register(email: string, password: string, confirmPassword: string) {
        const result = await request<{ token?: string; user?: any }>('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email, password, confirmPassword }),
        });

        storeToken(result?.token);
        return result?.user ?? result;
    },

    async logout() {
        await request('/auth/logout', { method: 'POST' });
        clearToken();
    },

    async currentUser() {
        const result = await request<{ user?: any }>('/auth/me');
        return result?.user ?? result;
    },
};

