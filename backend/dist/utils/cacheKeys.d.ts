/**
 * Утилиты для генерации ключей кэша
 * Обеспечивает единообразное именование ключей
 */
export declare class CacheKeys {
    private static readonly PREFIXES;
    /**
     * Ключ для заказ-наряда
     */
    static workOrder(id: number): string;
    /**
     * Ключ для списка заказ-нарядов
     */
    static workOrders(filters?: {
        status?: string;
        clientId?: number;
    }): string;
    /**
     * Ключ для пользователя
     */
    static user(id: number): string;
    /**
     * Ключ для пользователя по email
     */
    static userByEmail(email: string): string;
    /**
     * Ключ для списка пользователей
     */
    static users(role?: string): string;
    /**
     * Ключ для автомобиля
     */
    static vehicle(id: number): string;
    /**
     * Ключ для автомобиля по VIN
     */
    static vehicleByVIN(vin: string): string;
    /**
     * Ключ для списка автомобилей владельца
     */
    static vehiclesByOwner(ownerId: number): string;
    /**
     * Ключ для товара на складе
     */
    static inventory(id: number): string;
    /**
     * Ключ для списка товаров на складе
     */
    static inventoryList(filters?: {
        lowStock?: boolean;
    }): string;
    /**
     * Ключ для услуги
     */
    static service(id: number): string;
    /**
     * Ключ для списка услуг
     */
    static services(): string;
    /**
     * Ключ для настроек сайта
     */
    static siteSettings(): string;
    /**
     * Паттерн для инвалидации всех заказ-нарядов
     */
    static workOrdersPattern(): string;
    /**
     * Паттерн для инвалидации всех пользователей
     */
    static usersPattern(): string;
    /**
     * Паттерн для инвалидации всех автомобилей
     */
    static vehiclesPattern(): string;
    /**
     * Паттерн для инвалидации всего склада
     */
    static inventoryPattern(): string;
}
//# sourceMappingURL=cacheKeys.d.ts.map