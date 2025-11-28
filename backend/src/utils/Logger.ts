/**
 * Централизованная система логирования для backend
 * Поддерживает разные уровни логирования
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

    constructor() {
        // Определяем окружение
        this.isDevelopment = process.env.NODE_ENV !== 'production';

        // Устанавливаем уровень логирования
        // В production только ERROR и WARN, в development - все
        this.logLevel = this.isDevelopment ? LogLevel.DEBUG : LogLevel.WARN;

        // Позволяем переопределить через переменную окружения
        const envLogLevel = process.env.LOG_LEVEL;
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

    // Метод для совместимости с console
    log(message: string, ...args: any[]): void {
        this.info(message, args.length > 0 ? args : undefined);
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

