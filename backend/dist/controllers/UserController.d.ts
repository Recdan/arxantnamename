/**
 * UserController
 * REST API контроллеры для пользователей
 */
import { Request, Response } from 'express';
export declare class UserController {
    /**
     * GET /api/users
     * Получить всех пользователей
     */
    static getAll(req: Request, res: Response): Promise<any>;
    /**
     * GET /api/users/:id
     * Получить пользователя по ID
     */
    static getById(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/users
     * Создать нового пользователя
     */
    static create(req: Request, res: Response): Promise<any>;
    /**
     * PUT /api/users/:id
     * Обновить пользователя
     */
    static update(req: Request, res: Response): Promise<any>;
    /**
     * DELETE /api/users/:id
     * Удалить пользователя
     */
    static delete(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=UserController.d.ts.map