/**
 * VehicleController
 * REST API контроллеры для транспортных средств
 */
import { Request, Response } from 'express';
export declare class VehicleController {
    /**
     * GET /api/vehicles
     * Получить все транспортные средства
     */
    static getAll(req: Request, res: Response): Promise<any>;
    /**
     * GET /api/vehicles/:id
     * Получить транспортное средство по ID
     */
    static getById(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/vehicles
     * Создать новое транспортное средство
     */
    static create(req: Request, res: Response): Promise<any>;
    /**
     * PUT /api/vehicles/:id
     * Обновить транспортное средство
     */
    static update(req: Request, res: Response): Promise<any>;
    /**
     * DELETE /api/vehicles/:id
     * Удалить транспортное средство
     */
    static delete(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=VehicleController.d.ts.map