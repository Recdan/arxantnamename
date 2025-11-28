/**
 * Централизованная система логирования для backend
 * Поддерживает разные уровни логирования
 */
export declare enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
    NONE = 4
}
declare class Logger {
    private logLevel;
    private isDevelopment;
    constructor();
    private formatMessage;
    private writeLog;
    debug(message: string, data?: any, source?: string): void;
    info(message: string, data?: any, source?: string): void;
    warn(message: string, data?: any, source?: string): void;
    error(message: string, data?: any, source?: string): void;
    log(message: string, ...args: any[]): void;
    setLogLevel(level: LogLevel): void;
    getLogLevel(): LogLevel;
}
export declare const logger: Logger;
export declare const log: (message: string, ...args: any[]) => void;
export declare const debug: (message: string, data?: any, source?: string) => void;
export declare const info: (message: string, data?: any, source?: string) => void;
export declare const warn: (message: string, data?: any, source?: string) => void;
export declare const error: (message: string, data?: any, source?: string) => void;
export {};
//# sourceMappingURL=Logger.d.ts.map