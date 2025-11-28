/**
 * Middleware для кэширования ответов API
 * Автоматически кэширует GET запросы
 */

import { Request, Response, NextFunction } from 'express';
import { cacheService } from '../services/CacheService';
import { logger } from '../utils/Logger';

interface CacheOptions {
    ttl?: number; // Time to live в секундах
    keyGenerator?: (req: Request) => string; // Функция для генерации ключа
    skipCache?: (req: Request) => boolean; // Функция для пропуска кэша
}

/**
 * Middleware для кэширования GET запросов
 */
export function cacheMiddleware(options: CacheOptions = {}) {
    const {
        ttl = 60, // По умолчанию 1 минута
        keyGenerator,
        skipCache
    } = options;

    return async (req: Request, res: Response, next: NextFunction) => {
        // Кэшируем только GET запросы
        if (req.method !== 'GET') {
            return next();
        }

        // Проверяем, нужно ли пропустить кэш
        if (skipCache && skipCache(req)) {
            return next();
        }

        // Генерируем ключ кэша
        const cacheKey = keyGenerator 
            ? keyGenerator(req)
            : `cache:${req.method}:${req.originalUrl}`;

        try {
            // Пытаемся получить из кэша
            const cached = await cacheService.get(cacheKey);
            if (cached) {
                logger.debug('Ответ получен из кэша', { cacheKey });
                return res.json(cached);
            }

            // Сохраняем оригинальный метод res.json
            const originalJson = res.json.bind(res);
            
            // Переопределяем res.json для сохранения в кэш
            res.json = function(body: any) {
                // Сохраняем в кэш асинхронно (не блокируем ответ)
                cacheService.set(cacheKey, body, ttl).catch(err => {
                    logger.error('Ошибка при сохранении в кэш:', err);
                });
                
                return originalJson(body);
            };

            next();
        } catch (error) {
            logger.error('Ошибка в cacheMiddleware:', error);
            next();
        }
    };
}

/**
 * Middleware для инвалидации кэша после изменений
 */
export function invalidateCache(pattern: string) {
    return async (req: Request, res: Response, next: NextFunction) => {
        // Сохраняем оригинальный метод res.json
        const originalJson = res.json.bind(res);
        
        // Переопределяем res.json для инвалидации кэша
        res.json = function(body: any) {
            // Инвалидируем кэш асинхронно
            cacheService.invalidate(pattern).catch(err => {
                logger.error('Ошибка при инвалидации кэша:', err);
            });
            
            return originalJson(body);
        };

        next();
    };
}

