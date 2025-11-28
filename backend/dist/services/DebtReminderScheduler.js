"use strict";
/**
 * Debt Reminder Scheduler
 * Планировщик для автоматической отправки напоминаний о задолженности
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DebtReminderScheduler = void 0;
const cron = __importStar(require("node-cron"));
const DebtReminderService_1 = require("./DebtReminderService");
const Logger_1 = require("../utils/Logger");
class DebtReminderScheduler {
    /**
     * Запустить планировщик напоминаний
     * По умолчанию проверка каждый день в 9:00
     */
    static start(cronExpression = '0 9 * * *') {
        if (this.task) {
            Logger_1.logger.warn('Планировщик напоминаний о задолженности уже запущен');
            return;
        }
        Logger_1.logger.info(`Запуск планировщика напоминаний о задолженности (расписание: ${cronExpression})`);
        this.task = cron.schedule(cronExpression, async () => {
            try {
                Logger_1.logger.info('Запуск автоматической проверки задолженностей...');
                await DebtReminderService_1.DebtReminderService.sendRemindersForAllDebts();
            }
            catch (error) {
                Logger_1.logger.error('Ошибка при выполнении автоматической проверки задолженностей:', error);
            }
        }, {
            scheduled: true,
            timezone: 'Europe/Moscow'
        });
        Logger_1.logger.info('✅ Планировщик напоминаний о задолженности запущен');
    }
    /**
     * Остановить планировщик
     */
    static stop() {
        if (this.task) {
            this.task.stop();
            this.task = null;
            Logger_1.logger.info('Планировщик напоминаний о задолженности остановлен');
        }
    }
    /**
     * Перезапустить планировщик с новым расписанием
     */
    static restart(cronExpression = '0 9 * * *') {
        this.stop();
        this.start(cronExpression);
    }
}
exports.DebtReminderScheduler = DebtReminderScheduler;
DebtReminderScheduler.task = null;
//# sourceMappingURL=DebtReminderScheduler.js.map