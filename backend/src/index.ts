/**
 * Главный файл сервера
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import workOrdersRoutes from './routes/workOrders.routes';
import workOrderPaymentsRoutes from './routes/workOrderPayments.routes';
import usersRoutes from './routes/users.routes';
import vehiclesRoutes from './routes/vehicles.routes';
import inventoryRoutes from './routes/inventory.routes';
import servicesRoutes from './routes/services.routes';
import authRoutes from './routes/auth.routes';
import carWashRoutes from './routes/carWash.routes';
import suppliersRoutes from './routes/suppliers.routes';
import expensesRoutes from './routes/expenses.routes';
import applicationsRoutes from './routes/applications.routes';
import notesRoutes from './routes/notes.routes';
import notificationsRoutes from './routes/notifications.routes';
import invoicesRoutes from './routes/invoices.routes';
import cashRegisterRoutes from './routes/cashRegister.routes';
import calculationsRoutes from './routes/calculations.routes';
import reviewsRoutes from './routes/reviews.routes';
import selfServiceCarWashRoutes from './routes/selfServiceCarWash.routes';
import visitorsRoutes from './routes/visitors.routes';
import userSettingsRoutes from './routes/userSettings.routes';
import userSessionsRoutes from './routes/userSessions.routes';
import payrollRoutes from './routes/payroll.routes';
import activityLogsRoutes from './routes/activityLogs.routes';
import logsRoutes from './routes/logs.routes';
import businessMetricsRoutes from './routes/businessMetrics.routes';
import debtsRoutes from './routes/debts.routes';
import { logger } from './utils/Logger';
import { cacheService } from './services/CacheService';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);

// Инициализация Prisma Client через единый экземпляр
import { prisma, disconnectPrisma } from './utils/prisma';

// Асинхронная инициализация подключения к БД
(async () => {
    try {
        // Проверяем подключение к БД
        await prisma.$connect();
        logger.info('✅ Prisma Client подключен к базе данных');
        
        // Проверяем наличие таблицы User
        try {
            await prisma.$queryRaw`SELECT 1 FROM "User" LIMIT 1`;
            logger.info('✅ Таблица User существует');
        } catch (error: any) {
            logger.error('❌ Таблица User не найдена в базе данных!', { error: error.message });
            logger.error('⚠️ Выполните: npx prisma db push --accept-data-loss');
            // НЕ завершаем процесс, чтобы можно было исправить проблему
        }
    } catch (error) {
        logger.error('❌ Ошибка подключения Prisma Client к БД:', error);
        logger.error('⚠️ Проверьте DATABASE_URL в .env файле');
        // НЕ завершаем процесс, чтобы можно было исправить проблему
    }
})();

// Обработка необработанных исключений
process.on('uncaughtException', (error) => {
    logger.error('❌ Необработанное исключение:', error);
    // Не завершаем процесс, чтобы сервер продолжал работать
});

// Обработка необработанных промисов
process.on('unhandledRejection', (reason, promise) => {
    logger.error('❌ Необработанный промис:', reason);
    // Не завершаем процесс, чтобы сервер продолжал работать
});

// Инициализация кэша (неблокирующая)
cacheService.initialize().then(() => {
    if (cacheService.isReady()) {
        logger.info('✅ Кэш-сервис (Redis) инициализирован');
    } else {
        logger.warn('⚠️ Кэш-сервис (Redis) недоступен, работаем без кэша');
    }
}).catch((error) => {
    logger.warn('⚠️ Кэш-сервис недоступен, работаем без кэша:', error);
    // НЕ блокируем запуск backend из-за Redis
});

// Запуск планировщика напоминаний о задолженности
import { DebtReminderScheduler } from './services/DebtReminderScheduler';
const debtReminderCron = process.env.DEBT_REMINDER_CRON || '0 9 * * *'; // По умолчанию каждый день в 9:00
DebtReminderScheduler.start(debtReminderCron);

// Graceful shutdown
process.on('SIGTERM', async () => {
    logger.info('🛑 Получен SIGTERM, завершение работы...');
    DebtReminderScheduler.stop();
    await cacheService.disconnect();
    await disconnectPrisma();
    process.exit(0);
});

process.on('SIGINT', async () => {
    logger.info('🛑 Получен SIGINT, завершение работы...');
    DebtReminderScheduler.stop();
    await cacheService.disconnect();
    await disconnectPrisma();
    process.exit(0);
});

const corsOriginEnv = process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '';
const allowedOrigins = corsOriginEnv.split(',').map(o => o.trim()).filter(Boolean);
const isCorsDisabled = process.env.DISABLE_CORS === 'true';

if (isCorsDisabled) {
    app.use(cors({
        origin: true,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token'],
        exposedHeaders: ['X-CSRF-Token'],
    }));
    logger.warn('⚠️ CORS-проверки отключены (DISABLE_CORS=true)');
} else {
    app.use(cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            logger.warn('CORS: Origin отклонен', { origin, allowedOrigins });
            return callback(new Error('CORS origin not allowed'));
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token'],
        exposedHeaders: ['X-CSRF-Token'],
    }));
    logger.info(`✅ CORS настроен (${allowedOrigins.length ? allowedOrigins.join(', ') : 'любой origin'})`);
}

// Cookie parser
app.use(cookieParser());

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// CSRF защита - устанавливаем токен для всех запросов
// Request logging middleware
app.use((req: any, res: any, next: any) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        logger.debug(`${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
    });
    next();
});

// Health check handler, используется для /health и /api/health
const healthCheckHandler = async (req: any, res: any) => {
    try {
        // Быстрая проверка подключения к БД
        await prisma.$queryRaw`SELECT 1`;
        res.json({ 
            status: 'ok', 
            timestamp: new Date().toISOString(),
            database: 'connected'
        });
    } catch (error) {
        logger.error('❌ Ошибка подключения к БД:', error);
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
app.use('/api/auth', authRoutes);

app.use('/api/payroll', payrollRoutes);
app.use('/api/work-orders', workOrdersRoutes);
app.use('/api/work-orders', workOrderPaymentsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/vehicles', vehiclesRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/car-wash', carWashRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/applications', applicationsRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/cash-register', cashRegisterRoutes);
app.use('/api/calculations', calculationsRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/self-service-car-wash', selfServiceCarWashRoutes);
app.use('/api/visitors', visitorsRoutes);
app.use('/api/user-settings', userSettingsRoutes);
app.use('/api/user-sessions', userSessionsRoutes);
app.use('/api/activity-logs', activityLogsRoutes);
app.use('/api/business-metrics', businessMetricsRoutes);
app.use('/api/debts', debtsRoutes);
app.use('/api/logs', logsRoutes);
// Payroll routes moved to /api/payroll

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    logger.error('❌ Ошибка:', err);
    res.status(err.status || 500).json({
        error: err.message || 'Внутренняя ошибка сервера'
    });
});

// 404 handler
app.use((req: any, res: any) => {
    res.status(404).json({
        error: 'Маршрут не найден'
    });
});

// Запуск сервера с обработкой ошибок
const server = app.listen(PORT, '0.0.0.0', () => {
    logger.info(`🚀 Сервер запущен на порту ${PORT}`);
    logger.info(`📊 Health check: http://localhost:${PORT}/health`);
    logger.info(`💰 Payroll API: http://localhost:${PORT}/api/payroll`);
    logger.info(`🌐 API доступен на: http://0.0.0.0:${PORT}`);
});

// Обработка ошибок сервера
server.on('error', (error: any) => {
    if (error.syscall !== 'listen') {
        throw error;
    }

    const bind = typeof PORT === 'string' ? 'Pipe ' + PORT : 'Port ' + PORT;

    switch (error.code) {
        case 'EACCES':
            logger.error(`❌ ${bind} требует повышенных привилегий`);
            process.exit(1);
            break;
        case 'EADDRINUSE':
            logger.error(`❌ ${bind} уже используется`);
            process.exit(1);
            break;
        default:
            throw error;
    }
});

// Экспорт prisma для использования в других модулях (если нужно)
export { prisma };

