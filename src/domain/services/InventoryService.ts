/**
 * Доменный сервис для работы со складом
 * Содержит бизнес-логику работы с инвентарем
 */

import { InventoryItem } from '../../shared/types';
import { inventoryRepository } from '../../data/repositories';

export class InventoryService {
    /**
     * Проверить, достаточно ли товара на складе
     */
    static hasEnoughStock(item: InventoryItem, requiredQuantity: number): boolean {
        return (item.quantity || 0) >= requiredQuantity;
    }

    /**
     * Резервировать товар (уменьшить количество)
     */
    static async reserveItem(itemId: number, quantity: number): Promise<InventoryItem> {
        const item = await inventoryRepository.getById(itemId);
        if (!item) {
            throw new Error('Товар не найден');
        }

        if (!this.hasEnoughStock(item, quantity)) {
            throw new Error(`Недостаточно товара "${item.name}" на складе. Доступно: ${item.quantity}, требуется: ${quantity}`);
        }

        const newQuantity = (item.quantity || 0) - quantity;
        return inventoryRepository.updateQuantity(itemId, newQuantity);
    }

    /**
     * Вернуть товар на склад (увеличить количество)
     */
    static async returnItem(itemId: number, quantity: number): Promise<InventoryItem> {
        const item = await inventoryRepository.getById(itemId);
        if (!item) {
            throw new Error('Товар не найден');
        }

        const newQuantity = (item.quantity || 0) + quantity;
        return inventoryRepository.updateQuantity(itemId, newQuantity);
    }

    /**
     * Получить товары с низким остатком
     */
    static async getLowStockItems(threshold?: number): Promise<InventoryItem[]> {
        const items = await inventoryRepository.getAll();
        const minQuantity = threshold || 0;
        
        return items.filter(item => (item.quantity || 0) <= (item.minQuantity || 0) || (item.quantity || 0) <= minQuantity);
    }

    /**
     * Рассчитать прибыль от продажи товара
     */
    static calculateProfit(item: InventoryItem, quantity: number): number {
        const sellingPrice = (item.price || 0) * quantity;
        const costPrice = (item.costPrice || 0) * quantity;
        return sellingPrice - costPrice;
    }
}

