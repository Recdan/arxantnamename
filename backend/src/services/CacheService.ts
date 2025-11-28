/**
 * Сервис кэширования на основе Redis
 * Предоставляет методы для работы с кэшем
 */

import { createClient, RedisClientType } from 'redis';
import { logger } from '../utils/Logger';

export class CacheService {
    private client: RedisClientType | null = null;
    private isConnected: boolean = false;
    private connectionPromise: Promise<void> | null = null;

    constructor() {
        // Инициализация будет вызвана вручную через initialize()
    }

    /**
     * Инициализация подключения к Redis
     */
    async initialize(): Promise<void> {
        if (this.connectionPromise) {
            return this.connectionPromise;
        }

        this.connectionPromise = this.connect();
        return this.connectionPromise;
    }

    /**
     * Подключение к Redis
     */
    private async connect(): Promise<void> {
        try {
            const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
            
            // Проверяем, нужно ли вообще подключаться к Redis
            // Если Redis не установлен, просто пропускаем подключение
            if (process.env.DISABLE_REDIS === 'true') {
                logger.info('Redis отключен через DISABLE_REDIS=true');
                this.isConnected = false;
                return;
            }
            
            this.client = createClient({
                url: redisUrl,
                socket: {
                    connectTimeout: 5000, // 5 секунд таймаут на подключение
                    reconnectStrategy: (retries: number) => {
                        if (retries > 3) {
                            logger.warn('Redis: Превышено количество попыток переподключения, работаем без кэша');
                            this.isConnected = false;
                            return false; // Останавливаем попытки переподключения
                        }
                        return Math.min(retries * 100, 1000);
                    }
                }
            });

            this.client.on('error', (err: any) => {
                // Не логируем как ошибку, так как это может быть нормально (Redis не установлен)
                logger.warn('Redis недоступен, работаем без кэша:', err.message || err);
                this.isConnected = false;
            });

            this.client.on('connect', () => {
                logger.info('Redis: Подключение установлено');
            });

            this.client.on('ready', () => {
                logger.info('Redis: Клиент готов к работе');
                this.isConnected = true;
            });

            this.client.on('reconnecting', () => {
                logger.debug('Redis: Переподключение...');
            });

            // Пытаемся подключиться с таймаутом
            await Promise.race([
                this.client.connect(),
                new Promise<void>((_, reject) => {
                    setTimeout(() => reject(new Error('Redis connection timeout')), 5000);
                })
            ]);
        } catch (error: any) {
            // Не критичная ошибка - работаем без кэша
            logger.warn('Redis недоступен, работаем без кэша:', error.message || error);
            this.isConnected = false;
            this.client = null;
            // НЕ пробрасываем ошибку дальше, чтобы не блокировать запуск backend
        }
    }

    /**
     * Получить значение из кэша
     */
    async get<T>(key: string): Promise<T | null> {
        try {
            if (!this.isConnected || !this.client) {
                return null;
            }

            const value = await this.client.get(key);
            if (!value) {
                return null;
            }

            return JSON.parse(value) as T;
        } catch (error) {
            logger.error(`Ошибка при получении из кэша (ключ: ${key}):`, error);
            return null;
        }
    }

    /**
     * Установить значение в кэш
     */
    async set(key: string, value: any, ttlSeconds?: number): Promise<boolean> {
        try {
            if (!this.isConnected || !this.client) {
                return false;
            }

            const serialized = JSON.stringify(value);
            
            if (ttlSeconds) {
                await this.client.setEx(key, ttlSeconds, serialized);
            } else {
                await this.client.set(key, serialized);
            }

            return true;
        } catch (error) {
            logger.error(`Ошибка при установке в кэш (ключ: ${key}):`, error);
            return false;
        }
    }

    /**
     * Удалить значение из кэша
     */
    async delete(key: string): Promise<boolean> {
        try {
            if (!this.isConnected || !this.client) {
                return false;
            }

            await this.client.del(key);
            return true;
        } catch (error) {
            logger.error(`Ошибка при удалении из кэша (ключ: ${key}):`, error);
            return false;
        }
    }

    /**
     * Удалить все ключи по паттерну
     */
    async deletePattern(pattern: string): Promise<number> {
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
        } catch (error) {
            logger.error(`Ошибка при удалении по паттерну (${pattern}):`, error);
            return 0;
        }
    }

    /**
     * Проверить существование ключа
     */
    async exists(key: string): Promise<boolean> {
        try {
            if (!this.isConnected || !this.client) {
                return false;
            }

            const result = await this.client.exists(key);
            return result === 1;
        } catch (error) {
            logger.error(`Ошибка при проверке существования ключа (${key}):`, error);
            return false;
        }
    }

    /**
     * Установить время жизни ключа
     */
    async expire(key: string, seconds: number): Promise<boolean> {
        try {
            if (!this.isConnected || !this.client) {
                return false;
            }

            await this.client.expire(key, seconds);
            return true;
        } catch (error) {
            logger.error(`Ошибка при установке TTL (ключ: ${key}):`, error);
            return false;
        }
    }

    /**
     * Получить или установить значение (get or set)
     */
    async getOrSet<T>(
        key: string,
        fetchFn: () => Promise<T>,
        ttlSeconds?: number
    ): Promise<T> {
        // Пытаемся получить из кэша
        const cached = await this.get<T>(key);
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
    async invalidate(pattern: string): Promise<void> {
        await this.deletePattern(pattern);
        logger.info(`Кэш инвалидирован по паттерну: ${pattern}`);
    }

    /**
     * Очистить весь кэш
     */
    async clear(): Promise<void> {
        try {
            if (!this.isConnected || !this.client) {
                return;
            }

            await this.client.flushDb();
            logger.info('Весь кэш очищен');
        } catch (error) {
            logger.error('Ошибка при очистке кэша:', error);
        }
    }

    /**
     * Закрыть подключение
     */
    async disconnect(): Promise<void> {
        try {
            if (this.client) {
                await this.client.quit();
                this.isConnected = false;
                logger.info('Redis: Подключение закрыто');
            }
        } catch (error) {
            logger.error('Ошибка при закрытии подключения Redis:', error);
        }
    }

    /**
     * Проверить статус подключения
     */
    isReady(): boolean {
        return this.isConnected && this.client !== null;
    }
}

// Singleton instance
export const cacheService = new CacheService();

