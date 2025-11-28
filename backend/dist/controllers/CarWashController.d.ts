/**
 * CarWashController
 * REST API контроллеры для заказов на мойку
 */
import { Request, Response } from 'express';
export declare class CarWashController {
    /**
     * GET /api/car-wash
     * Получить все заказы на мойку
     */
    static getAll(req: Request, res: Response): Promise<any>;
    /**
     * GET /api/car-wash/:id
     * Получить заказ на мойку по ID
     */
    static getById(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/car-wash
     * Создать новый заказ на мойку
     */
    static create(req: Request, res: Response): Promise<any>;
    /**
     * PUT /api/car-wash/:id
     * Обновить заказ на мойку
     */
    static update(req: Request, res: Response): Promise<any>;
    /**
     * DELETE /api/car-wash/:id
     * Удалить заказ на мойку
     */
    static delete(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=CarWashController.d.ts.map