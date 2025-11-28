/**
 * Middleware для аутентификации и авторизации
 */
import { Request, Response, NextFunction } from 'express';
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
export declare const requireAuth: (req: AuthRequest, res: Response, next: NextFunction) => Promise<any>;
/**
 * Проверка роли пользователя
 */
export declare const requireRole: (...roles: string[]) => (req: AuthRequest, res: Response, next: NextFunction) => any;
/**
 * Алиас для requireAuth (для совместимости)
 */
export declare const authenticate: (req: AuthRequest, res: Response, next: NextFunction) => Promise<any>;
//# sourceMappingURL=auth.d.ts.map