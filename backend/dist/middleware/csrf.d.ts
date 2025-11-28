/**
 * CSRF Protection Middleware
 * Защита от Cross-Site Request Forgery атак
 */
import { Request, Response, NextFunction } from 'express';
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
export declare function generateCsrfToken(): string;
/**
 * Middleware для проверки CSRF токена
 * Проверяет соответствие токена из cookie и заголовка X-CSRF-Token
 */
export declare const csrfProtection: (req: CsrfRequest, res: Response, next: NextFunction) => any;
/**
 * Middleware для установки CSRF токена в cookie
 * Вызывается при первом запросе или при обновлении токена
 */
export declare const setCsrfToken: (req: CsrfRequest, res: Response, next: NextFunction) => void;
/**
 * Endpoint для получения CSRF токена
 * Используется фронтендом для получения токена при первой загрузке
 */
export declare const getCsrfToken: (req: CsrfRequest, res: Response) => any;
//# sourceMappingURL=csrf.d.ts.map