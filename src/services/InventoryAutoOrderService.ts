// ============================================
// InventoryAutoOrderService - Автоматическое управление заказами
// Проверяет остатки и создает PurchaseOrder при низком уровне
// ============================================

import { SupplierApiService } from './SupplierApiService';
import { apiService } from './ApiService';
import { logger } from './Logger';

export interface InventoryItem {
    id: number;
    name: string;
    sku: string;
    quantity: number;
    price: number;
    minQuantity: number;
    unit: string;
    // Новые поля для автоматического заказа
    min_stock_level?: number;
    reorder_quantity?: number;
    auto_reorder_enabled?: boolean;
    supplier_id?: number;
}

export interface PurchaseOrderDraft {
    id: number;
    supplier_id: number;
    status: 'draft';
    total_cost: number;
    items: Array<{
        product_name: string;
        part_number: string;
        quantity: number;
        cost_price: number;
    }>;
}

export class InventoryAutoOrderService {
    private static storageKey = {
        inventory: 'inventory',
        purchaseOrders: 'purchase_orders'
    };

    /**
     * Проверить склад и создать черновики заказов для позиций с низким остатком
     * Вызывается как Cron Job (ежедневно)
     */
    static async checkAndCreateReorderOrders(): Promise<PurchaseOrderDraft[]> {
        const inventory = await this.getAllInventory();
        const purchaseOrders = await this.getAllPurchaseOrders();
        
        // Группируем позиции по поставщикам
        const itemsBySupplier = new Map<number, InventoryItem[]>();
        
        inventory.forEach(item => {
            // Проверяем условие для автоматического заказа
            if (this.shouldReorder(item)) {
                const supplierId = item.supplier_id || 1; // По умолчанию первый поставщик
                
                if (!itemsBySupplier.has(supplierId)) {
                    itemsBySupplier.set(supplierId, []);
                }
                itemsBySupplier.get(supplierId)!.push(item);
            }
        });

        const createdOrders: PurchaseOrderDraft[] = [];

        // Создаем заказы для каждого поставщика
        for (const [supplierId, items] of itemsBySupplier.entries()) {
            // Проверяем, нет ли уже черновика для этого поставщика
            const existingDraft = purchaseOrders.find(
                po => po.supplier_id === supplierId && po.status === 'draft'
            );

            if (existingDraft) {
                // Обновляем существующий черновик
                await this.updateDraftOrder(existingDraft.id, items);
            } else {
                // Создаем новый черновик
                const newOrder = await this.createDraftOrder(supplierId, items);
                createdOrders.push(newOrder);
            }
        }

        return createdOrders;
    }

    /**
     * Проверка, нужно ли заказывать товар
     */
    private static shouldReorder(item: InventoryItem): boolean {
        // Если автоматический заказ отключен
        if (item.auto_reorder_enabled === false) return false;
        
        // Если не указан поставщик
        if (!item.supplier_id) return false;
        
        // Проверяем остаток
        const minLevel = item.min_stock_level ?? item.minQuantity;
        return item.quantity <= minLevel;
    }

    /**
     * Создать черновик заказа поставщику
     */
    private static async createDraftOrder(
        supplierId: number,
        items: InventoryItem[]
    ): Promise<PurchaseOrderDraft> {
        const orderItems = items.map(item => ({
            product_name: item.name,
            part_number: item.sku,
            quantity: item.reorder_quantity || item.minQuantity || 10,
            cost_price: item.price * 0.8 // Примерная стоимость закупки (80% от розничной)
        }));

        const totalCost = orderItems.reduce(
            (sum, item) => sum + (item.cost_price * item.quantity),
            0
        );

        const newOrder: PurchaseOrderDraft = {
            id: Date.now(), // Временный ID
            supplier_id: supplierId,
            status: 'draft',
            total_cost: totalCost,
            items: orderItems
        };

        // Сохраняем в серверных настройках
        const purchaseOrders = await this.getAllPurchaseOrders();
        purchaseOrders.push(newOrder);
        await this.savePurchaseOrders(purchaseOrders);

        return newOrder;
    }

    /**
     * Обновить существующий черновик заказа
     */
    private static async updateDraftOrder(
        orderId: number,
        items: InventoryItem[]
    ): Promise<void> {
        const purchaseOrders = await this.getAllPurchaseOrders();
        const orderIndex = purchaseOrders.findIndex(po => po.id === orderId);

        if (orderIndex === -1) return;

        const order = purchaseOrders[orderIndex];
        
        // Добавляем новые позиции (проверяем на дубликаты)
        items.forEach(item => {
            const existingItem = order.items.find(i => i.part_number === item.sku);
            
            if (!existingItem) {
                order.items.push({
                    product_name: item.name,
                    part_number: item.sku,
                    quantity: item.reorder_quantity || item.minQuantity || 10,
                    cost_price: item.price * 0.8
                });
            }
        });

        // Пересчитываем стоимость
        order.total_cost = order.items.reduce(
            (sum, item) => sum + (item.cost_price * item.quantity),
            0
        );

        purchaseOrders[orderIndex] = order;
        await this.savePurchaseOrders(purchaseOrders);
    }

    /**
     * Получить все черновики заказов
     */
    static async getDraftOrders(): Promise<PurchaseOrderDraft[]> {
        const purchaseOrders = await this.getAllPurchaseOrders();
        return purchaseOrders.filter(po => po.status === 'draft');
    }

    /**
     * Одобрить и отправить заказ поставщику
     */
    static async approveAndSendOrder(orderId: number): Promise<void> {
        const purchaseOrders = await this.getAllPurchaseOrders();
        const order = purchaseOrders.find(po => po.id === orderId);

        if (!order || order.status !== 'draft') {
            throw new Error('Заказ не найден или не является черновиком');
        }

        // Отправляем через SupplierApiService
        try {
            const result = await SupplierApiService.createPurchaseOrder({
                supplier_id: order.supplier_id,
                notes: `Автоматический заказ от ${new Date().toLocaleDateString('ru-RU')}`,
                items: order.items
            });

            // Обновляем статус заказа
            order.status = 'sent';
            const orderIndex = purchaseOrders.findIndex(po => po.id === orderId);
            purchaseOrders[orderIndex] = { ...order, ...result };

            await this.savePurchaseOrders(purchaseOrders);
        } catch (error) {
            logger.error('Ошибка отправки заказа:', error);
            throw error;
        }
    }

    /**
     * Эмуляция Cron Job (вызывается вручную или через планировщик)
     */
    static async runDailyCheck(): Promise<{
        checked: number;
        lowStock: number;
        ordersCreated: number;
    }> {
        const inventory = this.getAllInventory();
        const orders = await this.checkAndCreateReorderOrders();

        return {
            checked: inventory.length,
            lowStock: inventory.filter(item => this.shouldReorder(item)).length,
            ordersCreated: orders.length
        };
    }

    private static async getAllInventory(): Promise<InventoryItem[]> {
        try {
            const response = await apiService.getUserSetting('inventory_items');
            return response.success && response.data ? response.data.value : [];
        } catch (error) {
            logger.warn('Не удалось загрузить инвентарь:', error);
            return [];
        }
    }

    private static async getAllPurchaseOrders(): Promise<PurchaseOrderDraft[]> {
        try {
            const response = await apiService.getUserSetting('inventory_purchase_orders');
            return response.success && response.data ? response.data.value : [];
        } catch (error) {
            logger.warn('Не удалось загрузить заказы на закупку:', error);
            return [];
        }
    }

    /**
     * Сохранить черновики заказов
     */
    private static async savePurchaseOrders(orders: PurchaseOrderDraft[]): Promise<void> {
        try {
            await apiService.setUserSetting('inventory_purchase_orders', orders);
        } catch (error) {
            logger.error('Ошибка при сохранении заказов на закупку:', error);
        }
    }
}

