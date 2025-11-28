/**
 * Сервис для работы с заказ-нарядами на бэкенде
 * Содержит бизнес-логику между контроллером и БД
 */
import { WorkOrderStatus } from '@prisma/client';
export declare class WorkOrderService {
    /**
     * Создать заказ-наряд с валидацией
     */
    static create(data: {
        clientId: number;
        vehicleId: number;
        description: string;
        employeeId?: number;
        managerId?: number;
    }): Promise<any>;
    /**
     * Обновить статус заказ-наряда с проверкой переходов
     */
    static updateStatus(orderId: number, newStatus: WorkOrderStatus): Promise<any>;
    /**
     * Генерация номера заказ-наряда
     */
    private static generateOrderNumber;
    /**
     * Рассчитать итоговую стоимость заказ-наряда
     */
    static calculateTotalPrice(orderId: number): Promise<number>;
}
//# sourceMappingURL=WorkOrderService.d.ts.map