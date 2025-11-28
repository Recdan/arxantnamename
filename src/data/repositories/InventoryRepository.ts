/**
 * Репозиторий для работы со складом
 */

import { BaseRepository } from './BaseRepository';
import { InventoryItem } from '../../shared/types';

export class InventoryRepository extends BaseRepository<InventoryItem> {
    protected endpoint = '/inventory';

    /**
     * Получить товары с низким остатком
     */
    async getLowStock(minQuantity: number = 0): Promise<InventoryItem[]> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<InventoryItem[]>(`${this.endpoint}?lowStock=${minQuantity}`);
        } catch (error) {
            throw new Error(`Ошибка при получении товаров с низким остатком: ${error}`);
        }
    }

    /**
     * Обновить количество товара
     */
    async updateQuantity(id: number, quantity: number): Promise<InventoryItem> {
        return this.update(id, { quantity } as Partial<InventoryItem>);
    }
}

export const inventoryRepository = new InventoryRepository();

