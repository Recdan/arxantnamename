/**
 * Единый экземпляр PrismaClient для всего приложения
 * Предотвращает создание множественных подключений к БД
 */
import { PrismaClient } from '@prisma/client';
/**
 * Получить экземпляр PrismaClient
 * Создает новый экземпляр только при первом вызове
 */
export declare function getPrismaClient(): PrismaClient;
/**
 * Закрыть подключение к БД
 */
export declare function disconnectPrisma(): Promise<void>;
export declare const prisma: PrismaClient;
//# sourceMappingURL=prisma.d.ts.map