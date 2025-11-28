/**
 * SelfServiceCarWashController
 * REST API контроллеры для заказов на мойку самообслуживания
 */
import { Request, Response } from 'express';
export declare class SelfServiceCarWashController {
    /**
     * GET /api/self-service-car-wash
     * Получить все заказы на мойку самообслуживания
     */
    static getAll(req: Request, res: Response): Promise<any>;
    /**
     * GET /api/self-service-car-wash/:id
     * Получить заказ по ID
     */
    static getById(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/self-service-car-wash
     * Создать новый заказ
     */
    static create(req: Request, res: Response): Promise<any>;
    /**
     * PUT /api/self-service-car-wash/:id
     * Обновить заказ
     */
    static update(req: Request, res: Response): Promise<any>;
    /**
     * DELETE /api/self-service-car-wash/:id
     * Удалить заказ
     */
    static delete(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=SelfServiceCarWashController.d.ts.map