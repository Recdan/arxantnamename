/**
 * Middleware для аутентификации и авторизации
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/prisma';
import { logger } from '../utils/Logger';

export interface AuthRequest extends Request {
    user?: {
        id: number;
        email: string;
        role: string;
    };
    body: any;
    params: any;
    query: any;
    headers: any;
    ip: any;
    method: any;
    path: any;
    cookies: any;
}

/**
 * Проверка JWT токена
 * Если DISABLE_AUTH=true, пропускает без проверки (для разработки)
 */
export const requireAuth = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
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
        const token =
            req.cookies?.auth_token ||
            req.headers.authorization?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({
                error: 'Токен не предоставлен'
            });
        }

        const JWT_SECRET = process.env.JWT_SECRET;
        if (!JWT_SECRET || JWT_SECRET === 'your-secret-key') {
            logger.error('JWT_SECRET не установлен или использует дефолтное значение!', {}, 'auth.requireAuth');
            return res.status(500).json({
                error: 'Ошибка конфигурации сервера'
            });
        }
        const decoded = jwt.verify(token, JWT_SECRET) as any;

        // Проверяем, что пользователь существует и активен
        const user = await prisma.user.findUnique({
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
    } catch (error) {
        return res.status(401).json({
            error: 'Неверный или истекший токен'
        });
    }
};

/**
 * Проверка роли пользователя
 */
export const requireRole = (...roles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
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

/**
 * Алиас для requireAuth (для совместимости)
 */
export const authenticate = requireAuth;

