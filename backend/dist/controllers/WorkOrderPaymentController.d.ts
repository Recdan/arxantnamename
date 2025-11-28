/**
 * WorkOrderPaymentController
 * REST API контроллеры для платежей по заказ-нарядам
 */
import { Request, Response } from 'express';
export declare class WorkOrderPaymentController {
    /**
     * GET /api/work-orders/:orderId/payments
     * Получить все платежи по заказ-наряду
     */
    static getByWorkOrder(req: Request, res: Response): Promise<any>;
    /**
     * POST /api/work-orders/:orderId/payments
     * Создать новый платеж по заказ-наряду
     */
    static create(req: Request, res: Response): Promise<any>;
    /**
     * DELETE /api/work-orders/:orderId/payments/:paymentId
     * Удалить платеж
     */
    static delete(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=WorkOrderPaymentController.d.ts.map