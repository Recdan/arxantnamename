/**
 * UserSettingsController
 * REST API контроллеры для пользовательских настроек (замена localStorage)
 */
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
export declare class UserSettingsController {
    /**
     * GET /api/user-settings
     * Получить все настройки пользователя
     */
    static getAllSettings(req: AuthRequest, res: Response): Promise<any>;
    /**
     * GET /api/user-settings/:key
     * Получить конкретную настройку пользователя
     */
    static getSetting(req: AuthRequest, res: Response): Promise<any>;
    /**
     * POST /api/user-settings
     * Создать или обновить настройку пользователя
     */
    static setSetting(req: AuthRequest, res: Response): Promise<any>;
    /**
     * PUT /api/user-settings/batch
     * Массовое обновление настроек пользователя
     */
    static setBatchSettings(req: AuthRequest, res: Response): Promise<any>;
    /**
     * DELETE /api/user-settings/:key
     * Удалить настройку пользователя
     */
    static deleteSetting(req: AuthRequest, res: Response): Promise<any>;
    /**
     * DELETE /api/user-settings
     * Удалить все настройки пользователя
     */
    static deleteAllSettings(req: AuthRequest, res: Response): Promise<any>;
}
//# sourceMappingURL=UserSettingsController.d.ts.map