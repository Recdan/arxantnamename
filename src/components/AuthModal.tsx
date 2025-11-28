import React, { useCallback, useState } from 'react';
import { User, UserRole } from '../types';
import { AuthService } from '../services/AuthService';

interface AuthModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLogin: (user: User) => void;
}

const normalizeRole = (role?: string): UserRole => {
    const value = (role || 'client').toLowerCase();
    return value === 'admin' || value === 'employee' ? value : 'client';
};

const adaptUser = (payload: any): User => ({
    id: payload.id,
    email: payload.email,
    name: payload.name || payload.email,
    role: normalizeRole(payload.role),
});

export const AuthModal = React.memo(({ isOpen, onClose, onLogin }: AuthModalProps) => {
    const [mode, setMode] = useState<'login' | 'register'>('login');

    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [isLoggingIn, setIsLoggingIn] = useState(false);

    const [registerEmail, setRegisterEmail] = useState('');
    const [registerPassword, setRegisterPassword] = useState('');
    const [registerConfirmPassword, setRegisterConfirmPassword] = useState('');
    const [registerError, setRegisterError] = useState('');
    const [registerSuccess, setRegisterSuccess] = useState(false);
    const [isRegistering, setIsRegistering] = useState(false);

    const handleLogin = useCallback(async (event: React.FormEvent) => {
        event.preventDefault();
        setLoginError('');
        setIsLoggingIn(true);

        if (!loginEmail.trim() || !loginPassword.trim()) {
            setLoginError('Введите email и пароль');
            setIsLoggingIn(false);
            return;
        }

        try {
            const user = await AuthService.login(loginEmail.trim(), loginPassword);
            onLogin(adaptUser(user));
            setLoginEmail('');
            setLoginPassword('');
            onClose();
        } catch (error: any) {
            setLoginError(error.message || 'Не удалось выполнить вход');
        } finally {
            setIsLoggingIn(false);
        }
    }, [loginEmail, loginPassword, onLogin, onClose]);

    const handleRegister = useCallback(async (event: React.FormEvent) => {
        event.preventDefault();
        setRegisterError('');
        setRegisterSuccess(false);
        setIsRegistering(true);

        if (!registerEmail.trim()) {
            setRegisterError('Введите email');
            setIsRegistering(false);
            return;
        }

        if (!registerPassword || registerPassword.length < 6) {
            setRegisterError('Пароль должен быть не короче 6 символов');
            setIsRegistering(false);
            return;
        }

        if (registerPassword !== registerConfirmPassword) {
            setRegisterError('Пароли не совпадают');
            setIsRegistering(false);
            return;
        }

        try {
            const user = await AuthService.register(
                registerEmail.trim(),
                registerPassword,
                registerConfirmPassword
            );
            onLogin(adaptUser(user));
            setRegisterEmail('');
            setRegisterPassword('');
            setRegisterConfirmPassword('');
            setRegisterSuccess(true);
            setTimeout(() => {
                setRegisterSuccess(false);
                setMode('login');
                onClose();
            }, 1500);
        } catch (error: any) {
            setRegisterError(error.message || 'Ошибка регистрации. Попробуйте позже.');
        } finally {
            setIsRegistering(false);
        }
    }, [registerEmail, registerPassword, registerConfirmPassword, onLogin, onClose]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
            <div
                className="bg-slate-900 border border-cyan-500/30 rounded-lg p-8 w-full max-w-md shadow-2xl shadow-cyan-500/20"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex gap-2 mb-6 border-b border-slate-700">
                    <button
                        type="button"
                        onClick={() => {
                            setMode('login');
                            setLoginError('');
                            setRegisterError('');
                        }}
                        className={`flex-1 py-3 text-center font-semibold ${
                            mode === 'login' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400'
                        }`}
                    >
                        Вход
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setMode('register');
                            setLoginError('');
                            setRegisterError('');
                        }}
                        className={`flex-1 py-3 text-center font-semibold ${
                            mode === 'register' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400'
                        }`}
                    >
                        Регистрация
                    </button>
                </div>

                {mode === 'login' && (
                    <>
                        <h2 className="text-2xl font-bold text-white text-center mb-6">
                            Вход в <span className="text-cyan-400">личный кабинет</span>
                        </h2>
                        <form onSubmit={handleLogin} className="space-y-4">
                            <input
                                type="email"
                                value={loginEmail}
                                onChange={e => setLoginEmail(e.target.value)}
                                placeholder="Email"
                                className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                required
                            />
                            <input
                                type="password"
                                value={loginPassword}
                                onChange={e => setLoginPassword(e.target.value)}
                                placeholder="Пароль"
                                className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                required
                            />
                            {loginError && <p className="text-red-500 text-center text-sm">{loginError}</p>}
                            <button
                                type="submit"
                                disabled={isLoggingIn}
                                className={`w-full font-bold py-3 rounded-md text-lg transition-all duration-300 ${
                                    isLoggingIn
                                        ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                                        : 'bg-cyan-500 hover:bg-cyan-400 text-black'
                                }`}
                            >
                                {isLoggingIn ? 'Вход...' : 'Войти'}
                            </button>
                        </form>
                    </>
                )}

                {mode === 'register' && (
                    <>
                        <h2 className="text-2xl font-bold text-white text-center mb-6">
                            Регистрация в <span className="text-cyan-400">личном кабинете</span>
                        </h2>

                        {registerSuccess ? (
                            <div className="text-center text-green-400 text-sm mb-4">
                                Регистрация успешна! Выполняем вход...
                            </div>
                        ) : (
                            <form onSubmit={handleRegister} className="space-y-4">
                                <input
                                    type="email"
                                    value={registerEmail}
                                    onChange={e => setRegisterEmail(e.target.value)}
                                    placeholder="Email"
                                    className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                    required
                                />
                                <input
                                    type="password"
                                    value={registerPassword}
                                    onChange={e => setRegisterPassword(e.target.value)}
                                    placeholder="Пароль (минимум 6 символов)"
                                    className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                    required
                                    minLength={6}
                                />
                                <input
                                    type="password"
                                    value={registerConfirmPassword}
                                    onChange={e => setRegisterConfirmPassword(e.target.value)}
                                    placeholder="Подтвердите пароль"
                                    className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                    required
                                />
                                {registerError && <p className="text-red-500 text-center text-sm">{registerError}</p>}
                                <button
                                    type="submit"
                                    disabled={isRegistering}
                                    className={`w-full font-bold py-3 rounded-md text-lg transition-all duration-300 ${
                                        isRegistering
                                            ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                                            : 'bg-purple-500 hover:bg-purple-400 text-white'
                                    }`}
                                >
                                    {isRegistering ? 'Регистрация...' : 'Зарегистрироваться'}
                                </button>
                            </form>
                        )}
                    </>
                )}
            </div>
        </div>
    );
});

AuthModal.displayName = 'AuthModal';

