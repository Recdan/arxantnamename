"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LogsController = void 0;
const Logger_1 = require("../utils/Logger");
/**
 * LogsController
 * Принимает фронтовые логи/ошибки и просто пишет их в серверный лог,
 * чтобы фронт не получал 404.
 */
class LogsController {
    static async create(req, res) {
        try {
            const { level = 'info', message = '', context = {}, error } = req.body || {};
            Logger_1.logger.info('Client log entry', {
                level,
                message,
                context,
                error,
            }, 'LogsController.create');
            return res.status(204).send();
        }
        catch (err) {
            Logger_1.logger.error('Не удалось обработать клиентский лог', { error: err?.message || err }, 'LogsController.create');
            return res.status(500).json({ success: false, error: 'Не удалось сохранить лог' });
        }
    }
}
exports.LogsController = LogsController;
//# sourceMappingURL=LogsController.js.map