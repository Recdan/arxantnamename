/**
 * CSRF Protection Middleware
 * Защита от Cross-Site Request Forgery атак
 */

import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/Logger';
import * as crypto from 'crypto';

export interface CsrfRequest extends Request {
    csrfToken?: string;
    method: any;
    path: any;
    cookies: any;
    headers: any;
    ip: any;
}

/**
 * Генерация CSRF токена
 * Используется криптографически стойкий генератор случайных токенов
 */
export function generateCsrfToken(): string {
    // Генерируем криптографически стойкий случайный токен
    return crypto.randomBytes(32).toString('hex');
}

/**
 * Middleware для проверки CSRF токена
 * Проверяет соответствие токена из cookie и заголовка X-CSRF-Token
 */
export const csrfProtection = (
    req: CsrfRequest,
    res: Response,
    next: NextFunction
) => {
    // Временное отключение CSRF защиты для разработки (НЕ использовать в production!)
    if (process.env.DISABLE_CSRF === 'true') {
        return next();
    }

    // Пропускаем GET, HEAD, OPTIONS запросы (не изменяют состояние)
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }

    // Пропускаем запросы к публичным endpoints (авторизация, регистрация, получение CSRF токена)
    // Также пропускаем валидацию сессий (используется для проверки токенов)
    const publicPaths = [
        '/api/auth/login', 
        '/api/auth/register', 
        '/api/auth/validate',
        '/api/user-sessions/validate', // Валидация сессии не требует CSRF
        '/api/user-sessions/cleanup', // Очистка сессий (для cron)
        '/api/csrf-token',
        '/health'
    ];
    if (publicPaths.some(path => req.path === path || req.path.startsWith(path))) {
        return next();
    }

    // Получаем CSRF токен из cookie (проверяем все варианты регистра)
    const tokenFromCookie = req.cookies?.['X-CSRF-Token'] || 
                          req.cookies?.['x-csrf-token'] || 
                          req.cookies?.['X-Csrf-Token'];
    
    // Получаем CSRF токен из заголовка (проверяем все варианты регистра)
    const tokenFromHeader = (req.headers['x-csrf-token'] || 
                            req.headers['X-CSRF-Token'] || 
                            req.headers['X-Csrf-Token']) as string;

    // Проверяем наличие обоих токенов
    if (!tokenFromCookie || !tokenFromHeader) {
        logger.warn('CSRF защита: отсутствует CSRF токен', {
            path: req.path,
            method: req.method,
            hasCookie: !!tokenFromCookie,
            hasHeader: !!tokenFromHeader,
            ip: req.ip
        });
        return res.status(403).json({
            success: false,
            error: 'CSRF токен отсутствует или недействителен'
        });
    }

    // Проверяем соответствие токенов (Double Submit Cookie pattern)
    if (tokenFromCookie !== tokenFromHeader) {
        logger.warn('CSRF защита: токены не совпадают', {
            path: req.path,
            method: req.method,
            ip: req.ip
        });
        return res.status(403).json({
            success: false,
            error: 'CSRF токен недействителен'
        });
    }

    // Токены совпадают, пропускаем запрос
    next();
};

/**
 * Middleware для установки CSRF токена в cookie
 * Вызывается при первом запросе или при обновлении токена
 */
export const setCsrfToken = (
    req: CsrfRequest,
    res: Response,
    next: NextFunction
) => {
    // Если токен уже есть в cookie, используем его
    let token = req.cookies?.['X-CSRF-Token'];

    // Если токена нет, генерируем новый
    if (!token) {
        token = generateCsrfToken();
    }

    // Устанавливаем токен в cookie
    // HttpOnly: false - чтобы фронтенд мог прочитать токен из cookie
    // SameSite: 'lax' в production, 'strict' в development - защита от CSRF
    // Secure: true в production (требует HTTPS)
    res.cookie('X-CSRF-Token', token, {
        httpOnly: false, // Нужно false, чтобы фронтенд мог прочитать
        sameSite: process.env.NODE_ENV === 'production' ? 'lax' : 'strict', // lax для production (работает при переходах)
        secure: process.env.NODE_ENV === 'production', // HTTPS только в production
        maxAge: 24 * 60 * 60 * 1000, // 24 часа
        path: '/'
    });

    // Сохраняем токен в request для использования в контроллерах
    req.csrfToken = token;

    next();
};

/**
 * Endpoint для получения CSRF токена
 * Используется фронтендом для получения токена при первой загрузке
 */
export const getCsrfToken = (req: CsrfRequest, res: Response) => {
    // Генерируем новый токен
    const token = generateCsrfToken();

    // Устанавливаем токен в cookie
    res.cookie('X-CSRF-Token', token, {
        httpOnly: false,
        sameSite: process.env.NODE_ENV === 'production' ? 'lax' : 'strict', // lax для production
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000,
        path: '/'
    });

    // Возвращаем токен в ответе
    return res.json({
        success: true,
        data: {
            csrfToken: token
        }
    });
};

