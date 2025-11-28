/**
 * Middleware для кэширования ответов API
 * Автоматически кэширует GET запросы
 */
import { Request, Response, NextFunction } from 'express';
interface CacheOptions {
    ttl?: number;
    keyGenerator?: (req: Request) => string;
    skipCache?: (req: Request) => boolean;
}
/**
 * Middleware для кэширования GET запросов
 */
export declare function cacheMiddleware(options?: CacheOptions): (req: Request, res: Response, next: NextFunction) => Promise<any>;
/**
 * Middleware для инвалидации кэша после изменений
 */
export declare function invalidateCache(pattern: string): (req: Request, res: Response, next: NextFunction) => Promise<void>;
export {};
//# sourceMappingURL=cacheMiddleware.d.ts.map