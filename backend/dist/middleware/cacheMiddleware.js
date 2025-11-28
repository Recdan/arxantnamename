"use strict";
/**
 * Middleware для кэширования ответов API
 * Автоматически кэширует GET запросы
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheMiddleware = cacheMiddleware;
exports.invalidateCache = invalidateCache;
const CacheService_1 = require("../services/CacheService");
const Logger_1 = require("../utils/Logger");
/**
 * Middleware для кэширования GET запросов
 */
function cacheMiddleware(options = {}) {
    const { ttl = 60, // По умолчанию 1 минута
    keyGenerator, skipCache } = options;
    return async (req, res, next) => {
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
            const cached = await CacheService_1.cacheService.get(cacheKey);
            if (cached) {
                Logger_1.logger.debug('Ответ получен из кэша', { cacheKey });
                return res.json(cached);
            }
            // Сохраняем оригинальный метод res.json
            const originalJson = res.json.bind(res);
            // Переопределяем res.json для сохранения в кэш
            res.json = function (body) {
                // Сохраняем в кэш асинхронно (не блокируем ответ)
                CacheService_1.cacheService.set(cacheKey, body, ttl).catch(err => {
                    Logger_1.logger.error('Ошибка при сохранении в кэш:', err);
                });
                return originalJson(body);
            };
            next();
        }
        catch (error) {
            Logger_1.logger.error('Ошибка в cacheMiddleware:', error);
            next();
        }
    };
}
/**
 * Middleware для инвалидации кэша после изменений
 */
function invalidateCache(pattern) {
    return async (req, res, next) => {
        // Сохраняем оригинальный метод res.json
        const originalJson = res.json.bind(res);
        // Переопределяем res.json для инвалидации кэша
        res.json = function (body) {
            // Инвалидируем кэш асинхронно
            CacheService_1.cacheService.invalidate(pattern).catch(err => {
                Logger_1.logger.error('Ошибка при инвалидации кэша:', err);
            });
            return originalJson(body);
        };
        next();
    };
}
//# sourceMappingURL=cacheMiddleware.js.map