/**
 * VisitorController
 * REST API контроллеры для отслеживания посетителей
 */
import { Request, Response } from 'express';
export declare class VisitorController {
    /**
     * POST /api/visitors/track
     * Создать или обновить сессию посетителя
     */
    static trackVisit(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/visitors/activity
     * Обновить активность текущей сессии
     */
    static updateActivity(req: Request, res: Response): Promise<any>;
    /**
     * GET /api/visitors/online
     * Получить всех онлайн пользователей
     */
    static getOnlineUsers(req: Request, res: Response): Promise<any>;
    /**
     * GET /api/visitors/stats
     * Получить статистику посещений
     */
    static getStats(req: Request, res: Response): Promise<any>;
    /**
     * DELETE /api/visitors/sessions/:sessionId
     * Удалить сессию
     */
    static deleteSession(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/visitors/cleanup
     * Очистить старые сессии (старше 30 дней)
     */
    static cleanupOldSessions(req: Request, res: Response): Promise<any>;
    /**
     * Форматировать сессию для фронтенда
     */
    private static formatSession;
}
//# sourceMappingURL=VisitorController.d.ts.map