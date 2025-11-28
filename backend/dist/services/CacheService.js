"use strict";
/**
 * Сервис кэширования на основе Redis
 * Предоставляет методы для работы с кэшем
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheService = exports.CacheService = void 0;
const redis_1 = require("redis");
const Logger_1 = require("../utils/Logger");
class CacheService {
    constructor() {
        this.client = null;
        this.isConnected = false;
        this.connectionPromise = null;
        // Инициализация будет вызвана вручную через initialize()
    }
    /**
     * Инициализация подключения к Redis
     */
    async initialize() {
        if (this.connectionPromise) {
            return this.connectionPromise;
        }
        this.connectionPromise = this.connect();
        return this.connectionPromise;
    }
    /**
     * Подключение к Redis
     */
    async connect() {
        try {
            const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
            // Проверяем, нужно ли вообще подключаться к Redis
            // Если Redis не установлен, просто пропускаем подключение
            if (process.env.DISABLE_REDIS === 'true') {
                Logger_1.logger.info('Redis отключен через DISABLE_REDIS=true');
                this.isConnected = false;
                return;
            }
            this.client = (0, redis_1.createClient)({
                url: redisUrl,
                socket: {
                    connectTimeout: 5000, // 5 секунд таймаут на подключение
                    reconnectStrategy: (retries) => {
                        if (retries > 3) {
                            Logger_1.logger.warn('Redis: Превышено количество попыток переподключения, работаем без кэша');
                            this.isConnected = false;
                            return false; // Останавливаем попытки переподключения
                        }
                        return Math.min(retries * 100, 1000);
                    }
                }
            });
            this.client.on('error', (err) => {
                // Не логируем как ошибку, так как это может быть нормально (Redis не установлен)
                Logger_1.logger.warn('Redis недоступен, работаем без кэша:', err.message || err);
                this.isConnected = false;
            });
            this.client.on('connect', () => {
                Logger_1.logger.info('Redis: Подключение установлено');
            });
            this.client.on('ready', () => {
                Logger_1.logger.info('Redis: Клиент готов к работе');
                this.isConnected = true;
            });
            this.client.on('reconnecting', () => {
                Logger_1.logger.debug('Redis: Переподключение...');
            });
            // Пытаемся подключиться с таймаутом
            await Promise.race([
                this.client.connect(),
                new Promise((_, reject) => {
                    setTimeout(() => reject(new Error('Redis connection timeout')), 5000);
                })
            ]);
        }
        catch (error) {
            // Не критичная ошибка - работаем без кэша
            Logger_1.logger.warn('Redis недоступен, работаем без кэша:', error.message || error);
            this.isConnected = false;
            this.client = null;
            // НЕ пробрасываем ошибку дальше, чтобы не блокировать запуск backend
        }
    }
    /**
     * Получить значение из кэша
     */
    async get(key) {
        try {
            if (!this.isConnected || !this.client) {
                return null;
            }
            const value = await this.client.get(key);
            if (!value) {
                return null;
            }
            return JSON.parse(value);
        }
        catch (error) {
            Logger_1.logger.error(`Ошибка при получении из кэша (ключ: ${key}):`, error);
            return null;
        }
    }
    /**
     * Установить значение в кэш
     */
    async set(key, value, ttlSeconds) {
        try {
            if (!this.isConnected || !this.client) {
                return false;
            }
            const serialized = JSON.stringify(value);
            if (ttlSeconds) {
                await this.client.setEx(key, ttlSeconds, serialized);
            }
            else {
                await this.client.set(key, serialized);
            }
            return true;
        }
        catch (error) {
            Logger_1.logger.error(`Ошибка при установке в кэш (ключ: ${key}):`, error);
            return false;
        }
    }
    /**
     * Удалить значение из кэша
     */
    async delete(key) {
        try {
            if (!this.isConnected || !this.client) {
                return false;
            }
            await this.client.del(key);
            return true;
        }
        catch (error) {
            Logger_1.logger.error(`Ошибка при удалении из кэша (ключ: ${key}):`, error);
            return false;
        }
    }
    /**
     * Удалить все ключи по паттерну
     */
    async deletePattern(pattern) {
        try {
            if (!this.isConnected || !this.client) {
                return 0;
            }
            const keys = await this.client.keys(pattern);
            if (keys.length === 0) {
                return 0;
            }
            await this.client.del(keys);
            return keys.length;
        }
        catch (error) {
            Logger_1.logger.error(`Ошибка при удалении по паттерну (${pattern}):`, error);
            return 0;
        }
    }
    /**
     * Проверить существование ключа
     */
    async exists(key) {
        try {
            if (!this.isConnected || !this.client) {
                return false;
            }
            const result = await this.client.exists(key);
            return result === 1;
        }
        catch (error) {
            Logger_1.logger.error(`Ошибка при проверке существования ключа (${key}):`, error);
            return false;
        }
    }
    /**
     * Установить время жизни ключа
     */
    async expire(key, seconds) {
        try {
            if (!this.isConnected || !this.client) {
                return false;
            }
            await this.client.expire(key, seconds);
            return true;
        }
        catch (error) {
            Logger_1.logger.error(`Ошибка при установке TTL (ключ: ${key}):`, error);
            return false;
        }
    }
    /**
     * Получить или установить значение (get or set)
     */
    async getOrSet(key, fetchFn, ttlSeconds) {
        // Пытаемся получить из кэша
        const cached = await this.get(key);
        if (cached !== null) {
            return cached;
        }
        // Если нет в кэше, получаем данные
        const data = await fetchFn();
        // Сохраняем в кэш
        await this.set(key, data, ttlSeconds);
        return data;
    }
    /**
     * Инвалидировать кэш по паттерну
     */
    async invalidate(pattern) {
        await this.deletePattern(pattern);
        Logger_1.logger.info(`Кэш инвалидирован по паттерну: ${pattern}`);
    }
    /**
     * Очистить весь кэш
     */
    async clear() {
        try {
            if (!this.isConnected || !this.client) {
                return;
            }
            await this.client.flushDb();
            Logger_1.logger.info('Весь кэш очищен');
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при очистке кэша:', error);
        }
    }
    /**
     * Закрыть подключение
     */
    async disconnect() {
        try {
            if (this.client) {
                await this.client.quit();
                this.isConnected = false;
                Logger_1.logger.info('Redis: Подключение закрыто');
            }
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при закрытии подключения Redis:', error);
        }
    }
    /**
     * Проверить статус подключения
     */
    isReady() {
        return this.isConnected && this.client !== null;
    }
}
exports.CacheService = CacheService;
// Singleton instance
exports.cacheService = new CacheService();
//# sourceMappingURL=CacheService.js.map