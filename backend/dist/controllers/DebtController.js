"use strict";
/**
 * Debt Controller
 * Контроллер для работы с задолженностями
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DebtController = void 0;
const DebtReminderService_1 = require("../services/DebtReminderService");
const Logger_1 = require("../utils/Logger");
class DebtController {
    /**
     * Получить все задолженности
     */
    static async getAll(req, res) {
        try {
            const debts = await DebtReminderService_1.DebtReminderService.getDebts();
            res.json({
                success: true,
                data: debts
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении задолженностей:', error);
            res.status(500).json({
                success: false,
                error: 'Ошибка при получении задолженностей',
                message: error.message
            });
        }
    }
    /**
     * Получить статистику по задолженностям
     */
    static async getStatistics(req, res) {
        try {
            const statistics = await DebtReminderService_1.DebtReminderService.getDebtStatistics();
            res.json({
                success: true,
                data: statistics
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении статистики по задолженностям:', error);
            res.status(500).json({
                success: false,
                error: 'Ошибка при получении статистики',
                message: error.message
            });
        }
    }
    /**
     * Отправить напоминание вручную
     */
    static async sendReminder(req, res) {
        try {
            const { workOrderId } = req.params;
            if (!workOrderId) {
                res.status(400).json({
                    success: false,
                    error: 'Не указан ID заказ-наряда'
                });
                return;
            }
            const debts = await DebtReminderService_1.DebtReminderService.getDebts();
            const debt = debts.find(d => d.workOrderId === parseInt(workOrderId));
            if (!debt) {
                res.status(404).json({
                    success: false,
                    error: 'Задолженность не найдена'
                });
                return;
            }
            await DebtReminderService_1.DebtReminderService.sendDebtReminder(debt);
            res.json({
                success: true,
                message: 'Напоминание отправлено'
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при отправке напоминания:', error);
            res.status(500).json({
                success: false,
                error: 'Ошибка при отправке напоминания',
                message: error.message
            });
        }
    }
    /**
     * Отправить напоминания для всех задолженностей
     */
    static async sendAllReminders(req, res) {
        try {
            await DebtReminderService_1.DebtReminderService.sendRemindersForAllDebts();
            res.json({
                success: true,
                message: 'Напоминания отправлены'
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при отправке напоминаний:', error);
            res.status(500).json({
                success: false,
                error: 'Ошибка при отправке напоминаний',
                message: error.message
            });
        }
    }
}
exports.DebtController = DebtController;
//# sourceMappingURL=DebtController.js.map