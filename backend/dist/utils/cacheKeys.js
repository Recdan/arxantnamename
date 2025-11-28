"use strict";
/**
 * Утилиты для генерации ключей кэша
 * Обеспечивает единообразное именование ключей
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheKeys = void 0;
class CacheKeys {
    /**
     * Ключ для заказ-наряда
     */
    static workOrder(id) {
        return `${this.PREFIXES.WORK_ORDER}:${id}`;
    }
    /**
     * Ключ для списка заказ-нарядов
     */
    static workOrders(filters) {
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
    static user(id) {
        return `${this.PREFIXES.USER}:${id}`;
    }
    /**
     * Ключ для пользователя по email
     */
    static userByEmail(email) {
        return `${this.PREFIXES.USER}:email:${email}`;
    }
    /**
     * Ключ для списка пользователей
     */
    static users(role) {
        if (!role) {
            return this.PREFIXES.USERS;
        }
        return `${this.PREFIXES.USERS}:role:${role}`;
    }
    /**
     * Ключ для автомобиля
     */
    static vehicle(id) {
        return `${this.PREFIXES.VEHICLE}:${id}`;
    }
    /**
     * Ключ для автомобиля по VIN
     */
    static vehicleByVIN(vin) {
        return `${this.PREFIXES.VEHICLE}:vin:${vin}`;
    }
    /**
     * Ключ для списка автомобилей владельца
     */
    static vehiclesByOwner(ownerId) {
        return `${this.PREFIXES.VEHICLES}:owner:${ownerId}`;
    }
    /**
     * Ключ для товара на складе
     */
    static inventory(id) {
        return `${this.PREFIXES.INVENTORY}:${id}`;
    }
    /**
     * Ключ для списка товаров на складе
     */
    static inventoryList(filters) {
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
    static service(id) {
        return `${this.PREFIXES.SERVICE}:${id}`;
    }
    /**
     * Ключ для списка услуг
     */
    static services() {
        return this.PREFIXES.SERVICES;
    }
    /**
     * Ключ для настроек сайта
     */
    static siteSettings() {
        return this.PREFIXES.SITE_SETTINGS;
    }
    /**
     * Паттерн для инвалидации всех заказ-нарядов
     */
    static workOrdersPattern() {
        return `${this.PREFIXES.WORK_ORDERS}*`;
    }
    /**
     * Паттерн для инвалидации всех пользователей
     */
    static usersPattern() {
        return `${this.PREFIXES.USERS}*`;
    }
    /**
     * Паттерн для инвалидации всех автомобилей
     */
    static vehiclesPattern() {
        return `${this.PREFIXES.VEHICLES}*`;
    }
    /**
     * Паттерн для инвалидации всего склада
     */
    static inventoryPattern() {
        return `${this.PREFIXES.INVENTORY}*`;
    }
}
exports.CacheKeys = CacheKeys;
// Префиксы для разных типов данных
CacheKeys.PREFIXES = {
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
//# sourceMappingURL=cacheKeys.js.map