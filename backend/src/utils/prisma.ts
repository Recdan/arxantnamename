/**
 * Единый экземпляр PrismaClient для всего приложения
 * Предотвращает создание множественных подключений к БД
 */

import { PrismaClient } from '@prisma/client';
import { logger } from './Logger';

// Singleton экземпляр PrismaClient
let prismaInstance: PrismaClient | null = null;

/**
 * Получить экземпляр PrismaClient
 * Создает новый экземпляр только при первом вызове
 */
export function getPrismaClient(): PrismaClient {
    if (!prismaInstance) {
        logger.info('Инициализация PrismaClient...');
        prismaInstance = new PrismaClient({
            log: process.env.NODE_ENV === 'development' 
                ? ['query', 'error', 'warn'] 
                : ['error'],
        });

        // Обработка ошибок подключения
        prismaInstance.$on('error' as never, (e: any) => {
            logger.error('Prisma Client Error:', e);
        });

        // Graceful shutdown
        process.on('beforeExit', async () => {
            await prismaInstance?.$disconnect();
        });
    }

    return prismaInstance;
}

/**
 * Закрыть подключение к БД
 */
export async function disconnectPrisma(): Promise<void> {
    if (prismaInstance) {
        await prismaInstance.$disconnect();
        prismaInstance = null;
        logger.info('PrismaClient отключен');
    }
}

// Экспортируем экземпляр для удобства
export const prisma = getPrismaClient();

