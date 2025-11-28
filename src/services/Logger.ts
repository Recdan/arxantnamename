/**
 * Централизованная система логирования
 * Поддерживает разные уровни логирования и может быть настроена для production
 */

export enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
    NONE = 4
}

interface LogEntry {
    level: LogLevel;
    message: string;
    data?: any;
    timestamp: string;
    source?: string;
}

class Logger {
    private logLevel: LogLevel;
    private isDevelopment: boolean;
    private logs: LogEntry[] = [];
    private maxLogs: number = 1000; // Максимальное количество логов в памяти

    constructor() {
        // Определяем окружение
        this.isDevelopment = (import.meta as any).env?.MODE === 'development' || 
                            (import.meta as any).env?.DEV === true ||
                            !(import.meta as any).env?.PROD;

        // Устанавливаем уровень логирования
        // В production только ERROR и WARN, в development - все
        this.logLevel = this.isDevelopment ? LogLevel.DEBUG : LogLevel.WARN;

        // Позволяем переопределить через переменную окружения
        const envLogLevel = (import.meta as any).env?.VITE_LOG_LEVEL;
        if (envLogLevel) {
            this.logLevel = parseInt(envLogLevel) || this.logLevel;
        }
    }

    private formatMessage(level: LogLevel, message: string, data?: any, source?: string): string {
        const timestamp = new Date().toISOString();
        const levelName = LogLevel[level];
        const sourceStr = source ? `[${source}]` : '';
        
        return `${timestamp} [${levelName}] ${sourceStr} ${message}`;
    }

    private writeLog(level: LogLevel, message: string, data?: any, source?: string): void {
        if (level < this.logLevel) {
            return; // Пропускаем логи ниже текущего уровня
        }

        const timestamp = new Date().toISOString();
        const entry: LogEntry = {
            level,
            message,
            data,
            timestamp,
            source
        };

        // Сохраняем в память (с ограничением)
        this.logs.push(entry);
        if (this.logs.length > this.maxLogs) {
            this.logs.shift(); // Удаляем старые логи
        }

        // Выводим в консоль
        const formattedMessage = this.formatMessage(level, message, data, source);
        
        switch (level) {
            case LogLevel.DEBUG:
                if (this.isDevelopment) {
                    console.debug(formattedMessage, data !== undefined ? data : '');
                }
                break;
            case LogLevel.INFO:
                console.info(formattedMessage, data !== undefined ? data : '');
                break;
            case LogLevel.WARN:
                console.warn(formattedMessage, data !== undefined ? data : '');
                break;
            case LogLevel.ERROR:
                console.error(formattedMessage, data !== undefined ? data : '');
                break;
        }

        // В production можно отправлять ошибки на сервер
        if (level === LogLevel.ERROR && !this.isDevelopment) {
            this.sendErrorToServer(entry).catch(err => {
                // Игнорируем ошибки отправки логов
            });
        }
    }

    private async sendErrorToServer(entry: LogEntry): Promise<void> {
        try {
            // Отправляем только критические ошибки на сервер в production
            const apiUrl = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
            await fetch(`${apiUrl}/logs`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(entry),
                signal: AbortSignal.timeout(5000) // Таймаут 5 секунд
            });
        } catch (error) {
            // Игнорируем ошибки отправки, чтобы не создавать бесконечный цикл
        }
    }

    debug(message: string, data?: any, source?: string): void {
        this.writeLog(LogLevel.DEBUG, message, data, source);
    }

    info(message: string, data?: any, source?: string): void {
        this.writeLog(LogLevel.INFO, message, data, source);
    }

    warn(message: string, data?: any, source?: string): void {
        this.writeLog(LogLevel.WARN, message, data, source);
    }

    error(message: string, data?: any, source?: string): void {
        this.writeLog(LogLevel.ERROR, message, data, source);
    }

    // Методы для совместимости с console
    log(message: string, ...args: any[]): void {
        this.info(message, args.length > 0 ? args : undefined);
    }

    // Получить все логи (для отладки)
    getLogs(): LogEntry[] {
        return [...this.logs];
    }

    // Очистить логи
    clearLogs(): void {
        this.logs = [];
    }

    // Установить уровень логирования
    setLogLevel(level: LogLevel): void {
        this.logLevel = level;
    }

    // Получить текущий уровень логирования
    getLogLevel(): LogLevel {
        return this.logLevel;
    }
}

// Экспортируем singleton экземпляр
export const logger = new Logger();

// Экспортируем удобные функции для прямого использования
export const log = logger.log.bind(logger);
export const debug = logger.debug.bind(logger);
export const info = logger.info.bind(logger);
export const warn = logger.warn.bind(logger);
export const error = logger.error.bind(logger);
