/**
 * RequestThrottler - Сервис для ограничения частоты API запросов
 * Предотвращает перегрузку сервера слишком большим количеством одновременных запросов
 */

import { logger } from './Logger';

export interface ThrottleOptions {
    maxConcurrent: number; // Максимальное количество одновременных запросов
    delayBetween: number;  // Задержка между запросами в мс
    retryAttempts: number; // Количество попыток при ошибке
    retryDelay: number;    // Базовая задержка между попытками в мс (будет умножена на exponential backoff)
    useExponentialBackoff: boolean; // Использовать exponential backoff
    maxRetryDelay: number; // Максимальная задержка между попытками в мс
}

export class RequestThrottler {
    private static instance: RequestThrottler;
    private queue: Array<() => Promise<any>> = [];
    private activeRequests = 0;
    private options: ThrottleOptions;

    private constructor(options: Partial<ThrottleOptions> = {}) {
        this.options = {
            maxConcurrent: 3,     // Максимум 3 одновременных запроса
            delayBetween: 100,    // 100мс между запросами
            retryAttempts: 3,     // 3 попытки при ошибке
            retryDelay: 1000,     // 1 секунда базовая задержка
            useExponentialBackoff: true, // Использовать exponential backoff
            maxRetryDelay: 10000, // Максимум 10 секунд задержки
            ...options
        };
    }

    static getInstance(options?: Partial<ThrottleOptions>): RequestThrottler {
        if (!RequestThrottler.instance) {
            RequestThrottler.instance = new RequestThrottler(options);
        }
        return RequestThrottler.instance;
    }

    /**
     * Добавить запрос в очередь с ограничением частоты
     */
    async throttle<T>(requestFn: () => Promise<T>, context?: string): Promise<T> {
        return new Promise((resolve, reject) => {
            const executeRequest = async () => {
                if (this.activeRequests >= this.options.maxConcurrent) {
                    // Если достигнут лимит, добавляем в очередь
                    this.queue.push(executeRequest);
                    return;
                }

                this.activeRequests++;
                
                try {
                    logger.info(`🌐 API запрос: ${context || 'Unknown'} (активных: ${this.activeRequests})`);
                    
                    const result = await this.executeWithRetry(requestFn);
                    resolve(result);
                } catch (error) {
                    logger.error(`🌐 Ошибка сети для ${context || 'Unknown'}:`, error);
                    reject(error);
                } finally {
                    this.activeRequests--;
                    
                    // Обрабатываем следующий запрос из очереди с задержкой
                    if (this.queue.length > 0) {
                        setTimeout(() => {
                            const nextRequest = this.queue.shift();
                            if (nextRequest) {
                                nextRequest();
                            }
                        }, this.options.delayBetween);
                    }
                }
            };

            executeRequest();
        });
    }

    /**
     * Выполнить запрос с повторными попытками и exponential backoff
     */
    private async executeWithRetry<T>(requestFn: () => Promise<T>): Promise<T> {
        let lastError: Error;
        
        for (let attempt = 1; attempt <= this.options.retryAttempts; attempt++) {
            try {
                return await requestFn();
            } catch (error: any) {
                lastError = error;
                
                // Проверяем, стоит ли повторять запрос
                if (attempt < this.options.retryAttempts && this.shouldRetry(error)) {
                    // Вычисляем задержку с exponential backoff
                    const delay = this.calculateRetryDelay(attempt);
                    logger.warn(`⚠️ Попытка ${attempt}/${this.options.retryAttempts} неудачна, повторяем через ${delay}мс...`, { error: error.message || error }, 'RequestThrottler');
                    await this.delay(delay);
                    continue;
                }
                
                throw error;
            }
        }
        
        throw lastError!;
    }

    /**
     * Вычислить задержку для повторной попытки с exponential backoff
     */
    private calculateRetryDelay(attempt: number): number {
        if (!this.options.useExponentialBackoff) {
            return this.options.retryDelay;
        }
        
        // Exponential backoff: baseDelay * 2^(attempt - 1)
        const exponentialDelay = this.options.retryDelay * Math.pow(2, attempt - 1);
        
        // Добавляем случайное значение (jitter) для предотвращения thundering herd
        const jitter = Math.random() * 0.3 * exponentialDelay; // до 30% случайной задержки
        const delay = exponentialDelay + jitter;
        
        // Ограничиваем максимальной задержкой
        return Math.min(delay, this.options.maxRetryDelay);
    }

    /**
     * Определить, стоит ли повторять запрос при данной ошибке
     */
    private shouldRetry(error: any): boolean {
        // Проверяем на таймауты соединения
        if (error.message?.includes('ERR_CONNECTION_TIMED_OUT') || 
            error.message?.includes('CONNECTION_TIMED_OUT') ||
            error.name === 'TimeoutError' ||
            error.name === 'AbortError') {
            return true; // Таймаут соединения
        }
        
        // Повторяем только при сетевых ошибках или временных проблемах сервера
        if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
            return true; // Сетевая ошибка
        }
        
        if (error.message?.includes('ERR_INSUFFICIENT_RESOURCES')) {
            return true; // Недостаток ресурсов
        }
        
        if (error.message?.includes('ERR_NETWORK_CHANGED')) {
            return true; // Изменение сети
        }
        
        // HTTP ошибки сервера (5xx) - повторяем
        if (error.status >= 500 && error.status < 600) {
            return true; // Ошибки сервера
        }
        
        // Rate limit - повторяем с задержкой
        if (error.status === 429) {
            return true; // Rate limit exceeded
        }
        
        // 408 Request Timeout - повторяем
        if (error.status === 408) {
            return true;
        }
        
        // Не повторяем для клиентских ошибок (4xx кроме 408, 429)
        if (error.status >= 400 && error.status < 500) {
            return false;
        }
        
        return false;
    }

    /**
     * Задержка выполнения
     */
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Получить статистику очереди
     */
    getStats() {
        return {
            activeRequests: this.activeRequests,
            queueLength: this.queue.length,
            maxConcurrent: this.options.maxConcurrent
        };
    }

    /**
     * Очистить очередь (для экстренных случаев)
     */
    clearQueue() {
        this.queue = [];
        logger.warn('🚨 Очередь запросов очищена');
    }

    /**
     * Обновить настройки
     */
    updateOptions(newOptions: Partial<ThrottleOptions>) {
        this.options = { ...this.options, ...newOptions };
        logger.info('⚙️ Настройки throttler обновлены:', this.options);
    }
}

// Экспортируем готовый экземпляр с настройками по умолчанию
export const requestThrottler = RequestThrottler.getInstance({
    maxConcurrent: 3,    // Максимум 3 одновременных запроса
    delayBetween: 200,   // 200мс между запросами
    retryAttempts: 3,    // 3 попытки при ошибке
    retryDelay: 1000,    // 1 секунда базовая задержка
    useExponentialBackoff: true, // Использовать exponential backoff
    maxRetryDelay: 10000 // Максимум 10 секунд задержки
});
