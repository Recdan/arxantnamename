"use strict";
/**
 * Централизованная система логирования для backend
 * Поддерживает разные уровни логирования
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.error = exports.warn = exports.info = exports.debug = exports.log = exports.logger = exports.LogLevel = void 0;
var LogLevel;
(function (LogLevel) {
    LogLevel[LogLevel["DEBUG"] = 0] = "DEBUG";
    LogLevel[LogLevel["INFO"] = 1] = "INFO";
    LogLevel[LogLevel["WARN"] = 2] = "WARN";
    LogLevel[LogLevel["ERROR"] = 3] = "ERROR";
    LogLevel[LogLevel["NONE"] = 4] = "NONE";
})(LogLevel || (exports.LogLevel = LogLevel = {}));
class Logger {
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
    formatMessage(level, message, data, source) {
        const timestamp = new Date().toISOString();
        const levelName = LogLevel[level];
        const sourceStr = source ? `[${source}]` : '';
        return `${timestamp} [${levelName}] ${sourceStr} ${message}`;
    }
    writeLog(level, message, data, source) {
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
    debug(message, data, source) {
        this.writeLog(LogLevel.DEBUG, message, data, source);
    }
    info(message, data, source) {
        this.writeLog(LogLevel.INFO, message, data, source);
    }
    warn(message, data, source) {
        this.writeLog(LogLevel.WARN, message, data, source);
    }
    error(message, data, source) {
        this.writeLog(LogLevel.ERROR, message, data, source);
    }
    // Метод для совместимости с console
    log(message, ...args) {
        this.info(message, args.length > 0 ? args : undefined);
    }
    // Установить уровень логирования
    setLogLevel(level) {
        this.logLevel = level;
    }
    // Получить текущий уровень логирования
    getLogLevel() {
        return this.logLevel;
    }
}
// Экспортируем singleton экземпляр
exports.logger = new Logger();
// Экспортируем удобные функции для прямого использования
exports.log = exports.logger.log.bind(exports.logger);
exports.debug = exports.logger.debug.bind(exports.logger);
exports.info = exports.logger.info.bind(exports.logger);
exports.warn = exports.logger.warn.bind(exports.logger);
exports.error = exports.logger.error.bind(exports.logger);
//# sourceMappingURL=Logger.js.map