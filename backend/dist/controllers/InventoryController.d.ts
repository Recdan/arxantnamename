/**
 * InventoryController
 * REST API контроллеры для склада
 */
import { Request, Response } from 'express';
export declare class InventoryController {
    /**
     * GET /api/inventory
     * Получить все товары на складе
     */
    static getAll(req: Request, res: Response): Promise<any>;
    /**
     * GET /api/inventory/:id
     * Получить товар по ID
     */
    static getById(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/inventory
     * Создать новый товар
     */
    static create(req: Request, res: Response): Promise<any>;
    /**
     * PUT /api/inventory/:id
     * Обновить товар
     */
    static update(req: Request, res: Response): Promise<any>;
    /**
     * DELETE /api/inventory/:id
     * Удалить товар
     */
    static delete(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=InventoryController.d.ts.map