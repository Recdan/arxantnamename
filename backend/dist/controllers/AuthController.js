"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = require("../utils/prisma");
const Logger_1 = require("../utils/Logger");
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const cookieSecure = (() => {
    const override = process.env.COOKIE_SECURE?.toLowerCase();
    if (override === 'true') {
        return true;
    }
    if (override === 'false') {
        return false;
    }
    return process.env.NODE_ENV === 'production';
})();
const COOKIE_BASE = {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure,
    path: '/',
};
class AuthController {
    static normalizeEmail(email = '') {
        return email.trim().toLowerCase();
    }
    static validateEmail(email) {
        return EMAIL_REGEX.test(email);
    }
    static getJwtSecret() {
        const secret = process.env.JWT_SECRET;
        if (!secret || secret === 'your-secret-key') {
            throw new Error('JWT_SECRET не настроен');
        }
        return secret;
    }
    static generateToken(user) {
        return jsonwebtoken_1.default.sign({
            userId: user.id,
            email: user.email,
            role: user.role,
        }, this.getJwtSecret(), { expiresIn: '7d' });
    }
    static buildUserResponse(user) {
        return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: (user.role || 'CLIENT').toString().toLowerCase(),
        };
    }
    static setAuthCookie(res, token) {
        res.cookie('auth_token', token, {
            ...COOKIE_BASE,
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });
    }
    static clearAuthCookie(res) {
        res.clearCookie('auth_token', {
            ...COOKIE_BASE,
            maxAge: undefined,
        });
    }
    static async register(req, res) {
        try {
            const { email, password, confirmPassword, name } = req.body || {};
            const normalizedEmail = AuthController.normalizeEmail(email);
            if (!normalizedEmail || !AuthController.validateEmail(normalizedEmail)) {
                return res.status(400).json({ success: false, error: 'Введите корректный email' });
            }
            if (!password || typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
                return res.status(400).json({
                    success: false,
                    error: `Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов`,
                });
            }
            if (password !== confirmPassword) {
                return res.status(400).json({ success: false, error: 'Пароли не совпадают' });
            }
            const existing = await prisma_1.prisma.user.findUnique({
                where: { email: normalizedEmail },
            });
            if (existing) {
                return res.status(409).json({ success: false, error: 'Такой email уже зарегистрирован' });
            }
            const hashed = await bcryptjs_1.default.hash(password, 10);
            const user = await prisma_1.prisma.user.create({
                data: {
                    email: normalizedEmail,
                    password: hashed,
                    name: typeof name === 'string' && name.trim().length ? name.trim() : normalizedEmail.split('@')[0],
                    role: 'CLIENT',
                    isActive: true,
                },
            });
            const token = AuthController.generateToken(user);
            AuthController.setAuthCookie(res, token);
            return res.status(201).json({
                success: true,
                data: {
                    user: AuthController.buildUserResponse(user),
                    token,
                },
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка регистрации', { error: error.message || error });
            return res.status(500).json({
                success: false,
                error: 'Не удалось зарегистрироваться. Попробуйте позже.',
            });
        }
    }
    static async login(req, res) {
        try {
            const { email, password } = req.body || {};
            const normalizedEmail = AuthController.normalizeEmail(email);
            if (!normalizedEmail || !AuthController.validateEmail(normalizedEmail)) {
                return res.status(400).json({ success: false, error: 'Введите корректный email' });
            }
            if (!password) {
                return res.status(400).json({ success: false, error: 'Пароль обязателен' });
            }
            const user = await prisma_1.prisma.user.findUnique({
                where: { email: normalizedEmail },
            });
            if (!user) {
                return res.status(401).json({ success: false, error: 'Неверный email или пароль' });
            }
            if (!user.isActive) {
                return res.status(403).json({ success: false, error: 'Аккаунт деактивирован' });
            }
            const passwordValid = await bcryptjs_1.default.compare(password, user.password);
            if (!passwordValid) {
                return res.status(401).json({ success: false, error: 'Неверный email или пароль' });
            }
            const token = AuthController.generateToken(user);
            AuthController.setAuthCookie(res, token);
            return res.json({
                success: true,
                data: {
                    user: AuthController.buildUserResponse(user),
                    token,
                },
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка авторизации', { error: error.message || error });
            return res.status(500).json({
                success: false,
                error: 'Не удалось выполнить вход. Попробуйте позже.',
            });
        }
    }
    static async logout(_req, res) {
        AuthController.clearAuthCookie(res);
        return res.json({ success: true });
    }
    static async me(req, res) {
        try {
            const token = req.cookies?.auth_token || req.headers.authorization?.replace('Bearer ', '');
            if (!token) {
                return res.status(401).json({ success: false, error: 'Не авторизован' });
            }
            const decoded = jsonwebtoken_1.default.verify(token, AuthController.getJwtSecret());
            const user = await prisma_1.prisma.user.findUnique({
                where: { id: decoded.userId },
            });
            if (!user || !user.isActive) {
                return res.status(401).json({ success: false, error: 'Не авторизован' });
            }
            return res.json({ success: true, data: { user: AuthController.buildUserResponse(user) } });
        }
        catch (error) {
            Logger_1.logger.warn('Не удалось получить пользователя по токену', { error: error.message || error });
            return res.status(401).json({ success: false, error: 'Не авторизован' });
        }
    }
}
exports.AuthController = AuthController;
//# sourceMappingURL=AuthController.js.map