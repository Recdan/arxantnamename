"use strict";
/**
 * Middleware для аутентификации и авторизации
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = exports.requireRole = exports.requireAuth = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = require("../utils/prisma");
const Logger_1 = require("../utils/Logger");
/**
 * Проверка JWT токена
 * Если DISABLE_AUTH=true, пропускает без проверки (для разработки)
 */
const requireAuth = async (req, res, next) => {
    // Временное отключение аутентификации для синхронизации данных
    // В production это должно быть включено!
    if (process.env.DISABLE_AUTH === 'true') {
        // Устанавливаем дефолтного пользователя для разработки
        req.user = {
            id: 1,
            email: 'admin@example.com',
            role: 'ADMIN'
        };
        return next();
    }
    try {
        const token = req.cookies?.auth_token ||
            req.headers.authorization?.replace('Bearer ', '');
        if (!token) {
            return res.status(401).json({
                error: 'Токен не предоставлен'
            });
        }
        const JWT_SECRET = process.env.JWT_SECRET;
        if (!JWT_SECRET || JWT_SECRET === 'your-secret-key') {
            Logger_1.logger.error('JWT_SECRET не установлен или использует дефолтное значение!', {}, 'auth.requireAuth');
            return res.status(500).json({
                error: 'Ошибка конфигурации сервера'
            });
        }
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        // Проверяем, что пользователь существует и активен
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: decoded.userId },
            select: {
                id: true,
                email: true,
                role: true,
                isActive: true
            }
        });
        if (!user || !user.isActive) {
            return res.status(401).json({
                error: 'Пользователь не найден или неактивен'
            });
        }
        req.user = {
            id: user.id,
            email: user.email,
            role: user.role
        };
        next();
    }
    catch (error) {
        return res.status(401).json({
            error: 'Неверный или истекший токен'
        });
    }
};
exports.requireAuth = requireAuth;
/**
 * Проверка роли пользователя
 */
const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: 'Необходима авторизация'
            });
        }
        // Приводим роль к верхнему регистру для сравнения
        const userRole = req.user.role.toUpperCase();
        const allowedRoles = roles.map(r => r.toUpperCase());
        if (!allowedRoles.includes(userRole)) {
            return res.status(403).json({
                error: 'Недостаточно прав доступа'
            });
        }
        next();
    };
};
exports.requireRole = requireRole;
/**
 * Алиас для requireAuth (для совместимости)
 */
exports.authenticate = exports.requireAuth;
//# sourceMappingURL=auth.js.map