"use strict";
/**
 * Главный файл сервера
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const workOrders_routes_1 = __importDefault(require("./routes/workOrders.routes"));
const workOrderPayments_routes_1 = __importDefault(require("./routes/workOrderPayments.routes"));
const users_routes_1 = __importDefault(require("./routes/users.routes"));
const vehicles_routes_1 = __importDefault(require("./routes/vehicles.routes"));
const inventory_routes_1 = __importDefault(require("./routes/inventory.routes"));
const services_routes_1 = __importDefault(require("./routes/services.routes"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const carWash_routes_1 = __importDefault(require("./routes/carWash.routes"));
const suppliers_routes_1 = __importDefault(require("./routes/suppliers.routes"));
const expenses_routes_1 = __importDefault(require("./routes/expenses.routes"));
const applications_routes_1 = __importDefault(require("./routes/applications.routes"));
const notes_routes_1 = __importDefault(require("./routes/notes.routes"));
const notifications_routes_1 = __importDefault(require("./routes/notifications.routes"));
const invoices_routes_1 = __importDefault(require("./routes/invoices.routes"));
const cashRegister_routes_1 = __importDefault(require("./routes/cashRegister.routes"));
const calculations_routes_1 = __importDefault(require("./routes/calculations.routes"));
const reviews_routes_1 = __importDefault(require("./routes/reviews.routes"));
const selfServiceCarWash_routes_1 = __importDefault(require("./routes/selfServiceCarWash.routes"));
const visitors_routes_1 = __importDefault(require("./routes/visitors.routes"));
const userSettings_routes_1 = __importDefault(require("./routes/userSettings.routes"));
const userSessions_routes_1 = __importDefault(require("./routes/userSessions.routes"));
const payroll_routes_1 = __importDefault(require("./routes/payroll.routes"));
const activityLogs_routes_1 = __importDefault(require("./routes/activityLogs.routes"));
const logs_routes_1 = __importDefault(require("./routes/logs.routes"));
const businessMetrics_routes_1 = __importDefault(require("./routes/businessMetrics.routes"));
const debts_routes_1 = __importDefault(require("./routes/debts.routes"));
const Logger_1 = require("./utils/Logger");
const CacheService_1 = require("./services/CacheService");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = parseInt(process.env.PORT || '3001', 10);
// Инициализация Prisma Client через единый экземпляр
const prisma_1 = require("./utils/prisma");
Object.defineProperty(exports, "prisma", { enumerable: true, get: function () { return prisma_1.prisma; } });
// Асинхронная инициализация подключения к БД
(async () => {
    try {
        // Проверяем подключение к БД
        await prisma_1.prisma.$connect();
        Logger_1.logger.info('✅ Prisma Client подключен к базе данных');
        // Проверяем наличие таблицы User
        try {
            await prisma_1.prisma.$queryRaw `SELECT 1 FROM "User" LIMIT 1`;
            Logger_1.logger.info('✅ Таблица User существует');
        }
        catch (error) {
            Logger_1.logger.error('❌ Таблица User не найдена в базе данных!', { error: error.message });
            Logger_1.logger.error('⚠️ Выполните: npx prisma db push --accept-data-loss');
            // НЕ завершаем процесс, чтобы можно было исправить проблему
        }
    }
    catch (error) {
        Logger_1.logger.error('❌ Ошибка подключения Prisma Client к БД:', error);
        Logger_1.logger.error('⚠️ Проверьте DATABASE_URL в .env файле');
        // НЕ завершаем процесс, чтобы можно было исправить проблему
    }
})();
// Обработка необработанных исключений
process.on('uncaughtException', (error) => {
    Logger_1.logger.error('❌ Необработанное исключение:', error);
    // Не завершаем процесс, чтобы сервер продолжал работать
});
// Обработка необработанных промисов
process.on('unhandledRejection', (reason, promise) => {
    Logger_1.logger.error('❌ Необработанный промис:', reason);
    // Не завершаем процесс, чтобы сервер продолжал работать
});
// Инициализация кэша (неблокирующая)
CacheService_1.cacheService.initialize().then(() => {
    if (CacheService_1.cacheService.isReady()) {
        Logger_1.logger.info('✅ Кэш-сервис (Redis) инициализирован');
    }
    else {
        Logger_1.logger.warn('⚠️ Кэш-сервис (Redis) недоступен, работаем без кэша');
    }
}).catch((error) => {
    Logger_1.logger.warn('⚠️ Кэш-сервис недоступен, работаем без кэша:', error);
    // НЕ блокируем запуск backend из-за Redis
});
// Запуск планировщика напоминаний о задолженности
const DebtReminderScheduler_1 = require("./services/DebtReminderScheduler");
const debtReminderCron = process.env.DEBT_REMINDER_CRON || '0 9 * * *'; // По умолчанию каждый день в 9:00
DebtReminderScheduler_1.DebtReminderScheduler.start(debtReminderCron);
// Graceful shutdown
process.on('SIGTERM', async () => {
    Logger_1.logger.info('🛑 Получен SIGTERM, завершение работы...');
    DebtReminderScheduler_1.DebtReminderScheduler.stop();
    await CacheService_1.cacheService.disconnect();
    await (0, prisma_1.disconnectPrisma)();
    process.exit(0);
});
process.on('SIGINT', async () => {
    Logger_1.logger.info('🛑 Получен SIGINT, завершение работы...');
    DebtReminderScheduler_1.DebtReminderScheduler.stop();
    await CacheService_1.cacheService.disconnect();
    await (0, prisma_1.disconnectPrisma)();
    process.exit(0);
});
const corsOriginEnv = process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '';
const allowedOrigins = corsOriginEnv.split(',').map(o => o.trim()).filter(Boolean);
const isCorsDisabled = process.env.DISABLE_CORS === 'true';
if (isCorsDisabled) {
    app.use((0, cors_1.default)({
        origin: true,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token'],
        exposedHeaders: ['X-CSRF-Token'],
    }));
    Logger_1.logger.warn('⚠️ CORS-проверки отключены (DISABLE_CORS=true)');
}
else {
    app.use((0, cors_1.default)({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            Logger_1.logger.warn('CORS: Origin отклонен', { origin, allowedOrigins });
            return callback(new Error('CORS origin not allowed'));
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token'],
        exposedHeaders: ['X-CSRF-Token'],
    }));
    Logger_1.logger.info(`✅ CORS настроен (${allowedOrigins.length ? allowedOrigins.join(', ') : 'любой origin'})`);
}
// Cookie parser
app.use((0, cookie_parser_1.default)());
app.use(express_1.default.json({ limit: '50mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '50mb' }));
// CSRF защита - устанавливаем токен для всех запросов
// Request logging middleware
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        Logger_1.logger.debug(`${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
    });
    next();
});
// Health check handler, используется для /health и /api/health
const healthCheckHandler = async (req, res) => {
    try {
        // Быстрая проверка подключения к БД
        await prisma_1.prisma.$queryRaw `SELECT 1`;
        res.json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            database: 'connected'
        });
    }
    catch (error) {
        Logger_1.logger.error('❌ Ошибка подключения к БД:', error);
        res.status(503).json({
            status: 'error',
            timestamp: new Date().toISOString(),
            database: 'disconnected',
            error: 'Database connection failed'
        });
    }
};
// Health check с проверкой базы данных
app.get('/health', healthCheckHandler);
app.get('/api/health', healthCheckHandler);
// API Routes
// Auth routes должны быть ДО других маршрутов, так как не требуют аутентификации
app.use('/api/auth', auth_routes_1.default);
app.use('/api/payroll', payroll_routes_1.default);
app.use('/api/work-orders', workOrders_routes_1.default);
app.use('/api/work-orders', workOrderPayments_routes_1.default);
app.use('/api/users', users_routes_1.default);
app.use('/api/vehicles', vehicles_routes_1.default);
app.use('/api/inventory', inventory_routes_1.default);
app.use('/api/services', services_routes_1.default);
app.use('/api/car-wash', carWash_routes_1.default);
app.use('/api/suppliers', suppliers_routes_1.default);
app.use('/api/expenses', expenses_routes_1.default);
app.use('/api/applications', applications_routes_1.default);
app.use('/api/notes', notes_routes_1.default);
app.use('/api/notifications', notifications_routes_1.default);
app.use('/api/invoices', invoices_routes_1.default);
app.use('/api/cash-register', cashRegister_routes_1.default);
app.use('/api/calculations', calculations_routes_1.default);
app.use('/api/reviews', reviews_routes_1.default);
app.use('/api/self-service-car-wash', selfServiceCarWash_routes_1.default);
app.use('/api/visitors', visitors_routes_1.default);
app.use('/api/user-settings', userSettings_routes_1.default);
app.use('/api/user-sessions', userSessions_routes_1.default);
app.use('/api/activity-logs', activityLogs_routes_1.default);
app.use('/api/business-metrics', businessMetrics_routes_1.default);
app.use('/api/debts', debts_routes_1.default);
app.use('/api/logs', logs_routes_1.default);
// Payroll routes moved to /api/payroll
// Error handler
app.use((err, req, res, next) => {
    Logger_1.logger.error('❌ Ошибка:', err);
    res.status(err.status || 500).json({
        error: err.message || 'Внутренняя ошибка сервера'
    });
});
// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Маршрут не найден'
    });
});
// Запуск сервера с обработкой ошибок
const server = app.listen(PORT, '0.0.0.0', () => {
    Logger_1.logger.info(`🚀 Сервер запущен на порту ${PORT}`);
    Logger_1.logger.info(`📊 Health check: http://localhost:${PORT}/health`);
    Logger_1.logger.info(`💰 Payroll API: http://localhost:${PORT}/api/payroll`);
    Logger_1.logger.info(`🌐 API доступен на: http://0.0.0.0:${PORT}`);
});
// Обработка ошибок сервера
server.on('error', (error) => {
    if (error.syscall !== 'listen') {
        throw error;
    }
    const bind = typeof PORT === 'string' ? 'Pipe ' + PORT : 'Port ' + PORT;
    switch (error.code) {
        case 'EACCES':
            Logger_1.logger.error(`❌ ${bind} требует повышенных привилегий`);
            process.exit(1);
            break;
        case 'EADDRINUSE':
            Logger_1.logger.error(`❌ ${bind} уже используется`);
            process.exit(1);
            break;
        default:
            throw error;
    }
});
//# sourceMappingURL=index.js.map