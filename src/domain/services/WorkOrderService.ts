/**
 * Доменный сервис для работы с заказ-нарядами
 * Содержит бизнес-логику работы с заказ-нарядами
 */

import { WorkOrder } from '../../shared/types';

// Тип для статусов заказ-наряда
type WorkOrderStatus = WorkOrder['status'];
import { workOrderRepository } from '../../data/repositories';

export class WorkOrderService {
    /**
     * Рассчитать итоговую стоимость заказ-наряда
     */
    static calculateTotalPrice(order: WorkOrder): number {
        let total = 0;

        // Сумма услуг
        const servicesTotal = order.services.reduce((sum, service) => {
            const servicePrice = (service.price || 0) * (service.quantity || 1) * (service.coefficient || 1);
            const discount = servicePrice * ((service.discount || 0) / 100);
            return sum + servicePrice - discount;
        }, 0);

        // Применяем общую скидку на услуги
        const serviceDiscount = Math.max(order.serviceDiscount || 0, order.clientDiscount || 0);
        const servicesFinal = servicesTotal * (1 - serviceDiscount / 100);

        // Сумма запчастей
        const partsTotal = order.parts.reduce((sum, part) => {
            const partPrice = (part.sellingPrice || 0) * (part.quantity || 1);
            const discount = partPrice * ((part.discount || 0) / 100);
            return sum + partPrice - discount;
        }, 0);

        // Применяем общую скидку на запчасти
        const partsDiscount = Math.max(order.partsDiscount || 0, order.clientDiscount || 0);
        const partsFinal = partsTotal * (1 - partsDiscount / 100);

        total = servicesFinal + partsFinal;

        return Math.max(0, total);
    }

    /**
     * Проверить, можно ли изменить статус заказ-наряда
     */
    static canChangeStatus(currentStatus: WorkOrderStatus, newStatus: WorkOrderStatus): boolean {
        const allowedTransitions: Record<WorkOrderStatus, WorkOrderStatus[]> = {
            'Новая': ['В работе', 'Ожидает запчастей', 'Отменена'],
            'В работе': ['Ожидает запчастей', 'Готов к выдаче', 'Завершено', 'Не оплачен', 'Отменена'],
            'Ожидает запчастей': ['В работе', 'Готов к выдаче', 'Отменена'],
            'Готов к выдаче': ['Завершено', 'Не оплачен', 'Отменена'],
            'Завершено': [], // Финальный статус
            'Не оплачен': ['Завершено'], // Можно перевести в завершено после оплаты
            'Отменена': [] // Финальный статус
        };

        return allowedTransitions[currentStatus]?.includes(newStatus) || false;
    }

    /**
     * Получить заказ-наряды для клиента
     */
    static async getClientOrders(clientId: number): Promise<WorkOrder[]> {
        return workOrderRepository.getByClientId(clientId);
    }

    /**
     * Обновить статус заказ-наряда с проверкой
     */
    static async updateStatus(orderId: number, newStatus: WorkOrderStatus): Promise<WorkOrder> {
        const order = await workOrderRepository.getById(orderId);
        if (!order) {
            throw new Error('Заказ-наряд не найден');
        }

        if (!this.canChangeStatus(order.status, newStatus)) {
            throw new Error(`Невозможно изменить статус с "${order.status}" на "${newStatus}"`);
        }

        return workOrderRepository.updateStatus(orderId, newStatus);
    }
}

