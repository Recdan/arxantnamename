/**
 * Auto Inventory Service
 * Автоматическое резервирование и списание со склада
 * 
 * Реализует Модуль 4.1:
 * - Автоматическое резервирование при создании записи
 * - Автоматическое списание при завершении работы механиком
 */

import type { InventoryItem, Appointment, WorkOrder, InventoryTransaction } from '../types/core';
import { logger } from './Logger';

export interface Reservation {
    id?: number;
    appointmentId: number;
    inventoryItemId: number;
    quantity: number;
    status: 'reserved' | 'confirmed' | 'released' | 'consumed';
    reservedAt: Date;
    expiresAt?: Date;
}

export interface ServicePartsRequirement {
    serviceId: number;
    inventoryItemId?: number;
    partName: string;
    quantity: number;
    isRequired: boolean;
}

export class AutoInventoryService {
    /**
     * Автоматическое резервирование запчастей при создании записи
     * 
     * Алгоритм:
     * 1. Получить список услуг из appointment
     * 2. Найти требования к запчастям (service_parts_requirements)
     * 3. Проверить наличие на складе
     * 4. Создать резервирования (appointment_part_reservations)
     * 5. Уменьшить доступное количество (quantity - reserved)
     */
    static async reservePartsForAppointment(
        appointment: Appointment,
        services: Array<{ id: number; name: string }>,
        servicePartsRequirements: ServicePartsRequirement[],
        inventory: InventoryItem[]
    ): Promise<Reservation[]> {
        const reservations: Reservation[] = [];
        
        // Шаг 1-2: Получить требования к запчастям для услуг
        const requiredParts = this.calculateRequiredParts(
            services,
            servicePartsRequirements,
            inventory
        );
        
        // Шаг 3-4: Создать резервирования
        for (const part of requiredParts) {
            if (!part.itemId) {
                logger.warn(`Запчасть "${part.name}" не найдена в инвентаре, пропускаем`);
                continue;
            }
            
            const inventoryItem = inventory.find(i => i.id === part.itemId);
            if (!inventoryItem) {
                throw new Error(`Запчасть с ID ${part.itemId} не найдена`);
            }
            
            // Проверить наличие
            const availableQuantity = this.getAvailableQuantity(inventoryItem);
            
            if (availableQuantity < part.quantity) {
                throw new Error(
                    `Недостаточно "${part.name}" на складе. Требуется: ${part.quantity}, Доступно: ${availableQuantity}`
                );
            }
            
            // Создать резервирование
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 24); // Резерв на 24 часа
            
            reservations.push({
                appointmentId: appointment.id!,
                inventoryItemId: part.itemId,
                quantity: part.quantity,
                status: 'reserved',
                reservedAt: new Date(),
                expiresAt
            });
        }
        
        return reservations;
    }
    
    /**
     * Автоматическое списание запчастей при завершении работы
     * 
     * Алгоритм:
     * 1. Найти все резервирования для work_order
     * 2. Перевести статус в 'consumed'
     * 3. Создать inventory_transaction (тип 'out')
     * 4. Уменьшить quantity в inventory_items
     */
    static async consumeReservedParts(
        workOrder: WorkOrder,
        reservations: Reservation[],
        inventory: InventoryItem[]
    ): Promise<InventoryTransaction[]> {
        const transactions: InventoryTransaction[] = [];
        
        // Найти резервирования для этого work order (через appointment)
        const workOrderReservations = reservations.filter(r => 
            r.appointmentId === workOrder.appointmentId &&
            r.status === 'reserved'
        );
        
        for (const reservation of workOrderReservations) {
            const inventoryItem = inventory.find(i => i.id === reservation.inventoryItemId);
            if (!inventoryItem) {
                throw new Error(`Запчасть с ID ${reservation.inventoryItemId} не найдена`);
            }
            
            // Проверить, достаточно ли товара (с учетом резерва)
            if (inventoryItem.quantity < reservation.quantity) {
                throw new Error(
                    `Недостаточно товара "${inventoryItem.name}" для списания. Доступно: ${inventoryItem.quantity}, Требуется: ${reservation.quantity}`
                );
            }
            
            // Создать транзакцию списания
            const transaction: InventoryTransaction = {
                id: undefined,
                inventoryItemId: reservation.inventoryItemId,
                type: 'out',
                quantity: reservation.quantity,
                unit: inventoryItem.unit,
                price: inventoryItem.price,
                totalCost: inventoryItem.price * reservation.quantity,
                relatedWorkOrderId: workOrder.id,
                reservationId: reservation.id,
                autoTriggered: true,
                notes: `Автоматическое списание для заказ-наряда #${workOrder.orderNumber}`,
                createdBy: workOrder.employeeId,
                createdAt: new Date()
            };
            
            transactions.push(transaction);
            
            // Обновить статус резервирования
            reservation.status = 'consumed';
        }
        
        return transactions;
    }
    
    /**
     * Автоматическое снятие резерва (при отмене appointment или истечении срока)
     */
    static async releaseReservations(
        reservations: Reservation[],
        reason: 'expired' | 'cancelled'
    ): Promise<void> {
        for (const reservation of reservations) {
            if (reservation.status === 'reserved') {
                reservation.status = 'released';
            }
        }
    }
    
    /**
     * Расчет требуемых запчастей для услуг
     */
    private static calculateRequiredParts(
        services: Array<{ id: number; name: string }>,
        requirements: ServicePartsRequirement[],
        inventory: InventoryItem[]
    ): Array<{ itemId: number; name: string; quantity: number }> {
        const partsMap = new Map<number, { name: string; quantity: number }>();
        
        for (const service of services) {
            const serviceRequirements = requirements.filter(r => r.serviceId === service.id);
            
            for (const req of serviceRequirements) {
                if (!req.inventoryItemId) continue; // Пропускаем, если нет привязки к инвентарю
                
                if (partsMap.has(req.inventoryItemId)) {
                    const existing = partsMap.get(req.inventoryItemId)!;
                    existing.quantity += req.quantity;
                } else {
                    const inventoryItem = inventory.find(i => i.id === req.inventoryItemId);
                    partsMap.set(req.inventoryItemId, {
                        name: inventoryItem?.name || req.partName,
                        quantity: req.quantity
                    });
                }
            }
        }
        
        return Array.from(partsMap.entries()).map(([itemId, value]) => ({
            itemId,
            name: value.name,
            quantity: value.quantity
        }));
    }
    
    /**
     * Получить доступное количество с учетом резервов
     */
    private static getAvailableQuantity(item: InventoryItem): number {
        // В реальной системе здесь нужно вычесть зарезервированное количество
        // Для этого нужно запросить сумму quantity из appointment_part_reservations
        // где status = 'reserved' и inventory_item_id = item.id
        // Пока просто возвращаем quantity
        return item.quantity;
    }
    
    /**
     * Автоматическое создание черновика заказа при низком остатке
     * 
     * Алгоритм из Модуля 4.2:
     * 1. Проверить все товары, где quantity <= min_stock_level
     * 2. Создать черновик purchase_order
     * 3. Добавить товары в purchase_order_items с reorder_quantity
     */
    static async createDraftPurchaseOrders(
        inventory: InventoryItem[],
        supplierId: number
    ): Promise<{
        purchaseOrderId: number;
        items: Array<{ inventoryItemId: number; quantity: number }>;
    }> {
        const lowStockItems = inventory.filter(item => {
            if (!item.minStockLevel || !item.autoReorderEnabled) return false;
            return item.quantity <= item.minStockLevel;
        });
        
        if (lowStockItems.length === 0) {
            return { purchaseOrderId: 0, items: [] };
        }
        
        // Создать черновик заказа
        const items = lowStockItems.map(item => ({
            inventoryItemId: item.id,
            quantity: item.reorderQuantity || item.minStockLevel * 2 // По умолчанию заказ x2 от минимума
        }));
        
        // В реальной системе здесь создается запись в БД
        return {
            purchaseOrderId: Date.now(), // Временный ID, в реальности - из БД
            items
        };
    }
}

