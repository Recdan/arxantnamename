/**
 * ServiceController
 * REST API контроллеры для услуг
 */
import { Request, Response } from 'express';
export declare class ServiceController {
    /**
     * GET /api/services
     * Получить все услуги
     */
    static getAll(req: Request, res: Response): Promise<any>;
    /**
     * GET /api/services/:id
     * Получить услугу по ID
     */
    static getById(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/services
     * Создать новую услугу
     */
    static create(req: Request, res: Response): Promise<any>;
    /**
     * PUT /api/services/:id
     * Обновить услугу
     */
    static update(req: Request, res: Response): Promise<any>;
    /**
     * DELETE /api/services/:id
     * Удалить услугу
     */
    static delete(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=ServiceController.d.ts.map