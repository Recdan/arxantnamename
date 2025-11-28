"use strict";
/**
 * Единый экземпляр PrismaClient для всего приложения
 * Предотвращает создание множественных подключений к БД
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
exports.getPrismaClient = getPrismaClient;
exports.disconnectPrisma = disconnectPrisma;
const client_1 = require("@prisma/client");
const Logger_1 = require("./Logger");
// Singleton экземпляр PrismaClient
let prismaInstance = null;
/**
 * Получить экземпляр PrismaClient
 * Создает новый экземпляр только при первом вызове
 */
function getPrismaClient() {
    if (!prismaInstance) {
        Logger_1.logger.info('Инициализация PrismaClient...');
        prismaInstance = new client_1.PrismaClient({
            log: process.env.NODE_ENV === 'development'
                ? ['query', 'error', 'warn']
                : ['error'],
        });
        // Обработка ошибок подключения
        prismaInstance.$on('error', (e) => {
            Logger_1.logger.error('Prisma Client Error:', e);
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
async function disconnectPrisma() {
    if (prismaInstance) {
        await prismaInstance.$disconnect();
        prismaInstance = null;
        Logger_1.logger.info('PrismaClient отключен');
    }
}
// Экспортируем экземпляр для удобства
exports.prisma = getPrismaClient();
//# sourceMappingURL=prisma.js.map