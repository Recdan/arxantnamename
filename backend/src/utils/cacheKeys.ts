/**
 * Утилиты для генерации ключей кэша
 * Обеспечивает единообразное именование ключей
 */

export class CacheKeys {
    // Префиксы для разных типов данных
    private static readonly PREFIXES = {
        WORK_ORDER: 'wo',
        WORK_ORDERS: 'wo:list',
        USER: 'user',
        USERS: 'users:list',
        VEHICLE: 'vehicle',
        VEHICLES: 'vehicles:list',
        INVENTORY: 'inventory',
        INVENTORY_LIST: 'inventory:list',
        SERVICE: 'service',
        SERVICES: 'services:list',
        SETTINGS: 'settings',
        SITE_SETTINGS: 'site:settings'
    };

    /**
     * Ключ для заказ-наряда
     */
    static workOrder(id: number): string {
        return `${this.PREFIXES.WORK_ORDER}:${id}`;
    }

    /**
     * Ключ для списка заказ-нарядов
     */
    static workOrders(filters?: { status?: string; clientId?: number }): string {
        if (!filters || Object.keys(filters).length === 0) {
            return this.PREFIXES.WORK_ORDERS;
        }
        const filterStr = Object.entries(filters)
            .map(([key, value]) => `${key}:${value}`)
            .join(':');
        return `${this.PREFIXES.WORK_ORDERS}:${filterStr}`;
    }

    /**
     * Ключ для пользователя
     */
    static user(id: number): string {
        return `${this.PREFIXES.USER}:${id}`;
    }

    /**
     * Ключ для пользователя по email
     */
    static userByEmail(email: string): string {
        return `${this.PREFIXES.USER}:email:${email}`;
    }

    /**
     * Ключ для списка пользователей
     */
    static users(role?: string): string {
        if (!role) {
            return this.PREFIXES.USERS;
        }
        return `${this.PREFIXES.USERS}:role:${role}`;
    }

    /**
     * Ключ для автомобиля
     */
    static vehicle(id: number): string {
        return `${this.PREFIXES.VEHICLE}:${id}`;
    }

    /**
     * Ключ для автомобиля по VIN
     */
    static vehicleByVIN(vin: string): string {
        return `${this.PREFIXES.VEHICLE}:vin:${vin}`;
    }

    /**
     * Ключ для списка автомобилей владельца
     */
    static vehiclesByOwner(ownerId: number): string {
        return `${this.PREFIXES.VEHICLES}:owner:${ownerId}`;
    }

    /**
     * Ключ для товара на складе
     */
    static inventory(id: number): string {
        return `${this.PREFIXES.INVENTORY}:${id}`;
    }

    /**
     * Ключ для списка товаров на складе
     */
    static inventoryList(filters?: { lowStock?: boolean }): string {
        if (!filters || Object.keys(filters).length === 0) {
            return this.PREFIXES.INVENTORY_LIST;
        }
        const filterStr = Object.entries(filters)
            .map(([key, value]) => `${key}:${value}`)
            .join(':');
        return `${this.PREFIXES.INVENTORY_LIST}:${filterStr}`;
    }

    /**
     * Ключ для услуги
     */
    static service(id: number): string {
        return `${this.PREFIXES.SERVICE}:${id}`;
    }

    /**
     * Ключ для списка услуг
     */
    static services(): string {
        return this.PREFIXES.SERVICES;
    }

    /**
     * Ключ для настроек сайта
     */
    static siteSettings(): string {
        return this.PREFIXES.SITE_SETTINGS;
    }

    /**
     * Паттерн для инвалидации всех заказ-нарядов
     */
    static workOrdersPattern(): string {
        return `${this.PREFIXES.WORK_ORDERS}*`;
    }

    /**
     * Паттерн для инвалидации всех пользователей
     */
    static usersPattern(): string {
        return `${this.PREFIXES.USERS}*`;
    }

    /**
     * Паттерн для инвалидации всех автомобилей
     */
    static vehiclesPattern(): string {
        return `${this.PREFIXES.VEHICLES}*`;
    }

    /**
     * Паттерн для инвалидации всего склада
     */
    static inventoryPattern(): string {
        return `${this.PREFIXES.INVENTORY}*`;
    }
}

