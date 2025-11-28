/**
 * Сервис кэширования на основе Redis
 * Предоставляет методы для работы с кэшем
 */
export declare class CacheService {
    private client;
    private isConnected;
    private connectionPromise;
    constructor();
    /**
     * Инициализация подключения к Redis
     */
    initialize(): Promise<void>;
    /**
     * Подключение к Redis
     */
    private connect;
    /**
     * Получить значение из кэша
     */
    get<T>(key: string): Promise<T | null>;
    /**
     * Установить значение в кэш
     */
    set(key: string, value: any, ttlSeconds?: number): Promise<boolean>;
    /**
     * Удалить значение из кэша
     */
    delete(key: string): Promise<boolean>;
    /**
     * Удалить все ключи по паттерну
     */
    deletePattern(pattern: string): Promise<number>;
    /**
     * Проверить существование ключа
     */
    exists(key: string): Promise<boolean>;
    /**
     * Установить время жизни ключа
     */
    expire(key: string, seconds: number): Promise<boolean>;
    /**
     * Получить или установить значение (get or set)
     */
    getOrSet<T>(key: string, fetchFn: () => Promise<T>, ttlSeconds?: number): Promise<T>;
    /**
     * Инвалидировать кэш по паттерну
     */
    invalidate(pattern: string): Promise<void>;
    /**
     * Очистить весь кэш
     */
    clear(): Promise<void>;
    /**
     * Закрыть подключение
     */
    disconnect(): Promise<void>;
    /**
     * Проверить статус подключения
     */
    isReady(): boolean;
}
export declare const cacheService: CacheService;
//# sourceMappingURL=CacheService.d.ts.map