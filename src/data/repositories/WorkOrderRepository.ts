/**
 * Репозиторий для работы с заказ-нарядами
 */

import { BaseRepository } from './BaseRepository';
import { WorkOrder } from '../../shared/types';

export class WorkOrderRepository extends BaseRepository<WorkOrder> {
    protected endpoint = '/work-orders';

    /**
     * Получить заказ-наряды по статусу
     */
    async getByStatus(status: WorkOrder['status']): Promise<WorkOrder[]> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<WorkOrder[]>(`${this.endpoint}?status=${status}`);
        } catch (error) {
            throw new Error(`Ошибка при получении заказ-нарядов по статусу: ${error}`);
        }
    }

    /**
     * Получить заказ-наряды клиента
     */
    async getByClientId(clientId: number): Promise<WorkOrder[]> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<WorkOrder[]>(`${this.endpoint}?clientId=${clientId}`);
        } catch (error) {
            throw new Error(`Ошибка при получении заказ-нарядов клиента: ${error}`);
        }
    }

    /**
     * Обновить статус заказ-наряда
     */
    async updateStatus(id: number, status: WorkOrder['status']): Promise<WorkOrder> {
        return this.update(id, { status } as Partial<WorkOrder>);
    }
}

export const workOrderRepository = new WorkOrderRepository();

