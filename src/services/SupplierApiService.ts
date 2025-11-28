// ============================================
// SupplierApiService — каркас интеграции с API поставщика
// ВАЖНО: Не храните секретные ключи в клиентском коде.
// Здесь лишь структура; реальные вызовы должны идти через бэкенд-прокси.
// ============================================

export type PurchaseOrderStatus = 'created' | 'sent' | 'received' | 'cancelled';

export interface Supplier {
    id: number;
    name: string;
    api_endpoint_url?: string;
    is_active: boolean;
}

export interface PurchaseOrderItemInput {
    product_name: string;
    part_number?: string;
    quantity: number;
    cost_price: number;
}

export interface PurchaseOrderInput {
    supplier_id: number;
    notes?: string;
    items: PurchaseOrderItemInput[];
}

export interface PurchaseOrderDTO {
    id: number;
    supplier_id: number;
    external_id?: string;
    status: PurchaseOrderStatus;
    total_cost: number;
    currency: string;
    notes?: string;
    created_at: string;
    sent_at?: string;
    received_at?: string;
}

export class SupplierApiService {
    // Ключи читаем из env, но не используем их в браузере для прямых вызовов
    private static get apiKey(): string | undefined {
        // Никогда не добавляйте VITE_ префикс для секретов
        return undefined;
    }

    private static get apiSecret(): string | undefined {
        return undefined;
    }

    // Базовый URL бэкенд-прокси (должен быть реализован на сервере)
    private static get proxyBase(): string {
        return '/api/supplier';
    }

    // Поиск продуктов у поставщика (через бэкенд)
    static async fetchProducts(query: string): Promise<any[]> {
        // TODO: Реализовать вызов к вашему бэкенду
        // Пример: const res = await fetch(`${this.proxyBase}/products?q=${encodeURIComponent(query)}`);
        // return await res.json();
        return [];
    }

    // Создание заказа поставщику
    static async createPurchaseOrder(order: PurchaseOrderInput): Promise<PurchaseOrderDTO> {
        // TODO: Реализовать POST на ваш бэкенд с телом заказа
        // Пример: const res = await fetch(`${this.proxyBase}/purchase-orders`, { method:'POST', body: JSON.stringify(order) });
        // return await res.json();
        return {
            id: Date.now(),
            supplier_id: order.supplier_id,
            status: 'created',
            total_cost: order.items.reduce((s, i) => s + i.cost_price * i.quantity, 0),
            currency: 'RUB',
            created_at: new Date().toISOString()
        };
    }

    // Получение статуса заказа у поставщика
    static async getOrderStatus(externalOrderId: string): Promise<{ status: PurchaseOrderStatus; raw?: any; }> {
        // TODO: Реализовать GET на ваш бэкенд, который обратится к поставщику
        return { status: 'sent' };
    }

    // Псевдо-обработка статуса "received": пополняем склад (через колбэк)
    static async handleReceived(
        purchaseOrder: PurchaseOrderDTO,
        items: PurchaseOrderItemInput[],
        replenishInventory: (item: { name: string; partNumber?: string; quantity: number; costPrice: number; }) => void
    ): Promise<void> {
        if (purchaseOrder.status !== 'received') return;
        for (const it of items) {
            replenishInventory({
                name: it.product_name,
                partNumber: it.part_number,
                quantity: it.quantity,
                costPrice: it.cost_price
            });
        }
    }
}



