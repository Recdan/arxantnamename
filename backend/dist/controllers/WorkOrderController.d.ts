/**
 * WorkOrderController
 * REST API контроллеры для заказ-нарядов
 */
import { Request, Response } from 'express';
export declare class WorkOrderController {
    /**
     * GET /api/work-orders
     * Получить все заказ-наряды
     */
    static getAll(req: Request, res: Response): Promise<any>;
    /**
     * GET /api/work-orders/:id
     * Получить заказ-наряд по ID
     */
    static getById(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/work-orders
     * Создать новый заказ-наряд
     */
    static create(req: Request, res: Response): Promise<any>;
    /**
     * PUT /api/work-orders/:id
     * Обновить заказ-наряд
     */
    static update(req: Request, res: Response): Promise<any>;
    /**
     * DELETE /api/work-orders/:id
     * Удалить заказ-наряд
     */
    static delete(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=WorkOrderController.d.ts.map