/**
 * UserSessionController
 * REST API контроллеры для управления сессиями пользователей (замена localStorage)
 */
import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
export declare class UserSessionController {
    /**
     * POST /api/user-sessions/create
     * Создать новую сессию пользователя
     */
    static createSession(req: AuthRequest, res: Response): Promise<any>;
    /**
     * GET /api/user-sessions
     * Получить все активные сессии пользователя
     */
    static getUserSessions(req: AuthRequest, res: Response): Promise<any>;
    /**
     * POST /api/user-sessions/validate
     * Проверить валидность сессии
     */
    static validateSession(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/user-sessions/refresh
     * Обновить сессию пользователя
     */
    static refreshSession(req: AuthRequest, res: Response): Promise<any>;
    /**
     * DELETE /api/user-sessions/:sessionId
     * Удалить конкретную сессию
     */
    static deleteSession(req: AuthRequest, res: Response): Promise<any>;
    /**
     * DELETE /api/user-sessions/logout-all
     * Завершить все сессии пользователя
     */
    static logoutAllSessions(req: AuthRequest, res: Response): Promise<any>;
    /**
     * POST /api/user-sessions/cleanup
     * Очистить истекшие сессии
     */
    static cleanupExpiredSessions(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=UserSessionController.d.ts.map