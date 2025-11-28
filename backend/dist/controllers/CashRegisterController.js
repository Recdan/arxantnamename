"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CashRegisterController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
class CashRegisterController {
    static async getBalance(req, res) {
        try {
            const transactions = await prisma_1.prisma.cashTransaction.findMany({
                orderBy: { date: 'desc' }
            });
            let balance = 0;
            transactions.forEach((t) => {
                if (t.type === 'INCOME') {
                    balance += Number(t.amount);
                }
                else {
                    balance -= Number(t.amount);
                }
            });
            const formatted = transactions.map((t) => ({
                id: t.id,
                type: t.type === 'INCOME' ? 'income' : 'expense',
                amount: Number(t.amount),
                date: t.date.toISOString().split('T')[0],
                description: t.description,
                source: t.source || 'manual',
                refId: t.refId || undefined
            }));
            return res.json({
                success: true,
                data: {
                    balance,
                    transactions: formatted
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении кассы:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async addTransaction(req, res) {
        try {
            const { type, amount, date, description, source, refId } = req.body;
            if (!type || !amount || !description) {
                return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
            }
            const transaction = await prisma_1.prisma.cashTransaction.create({
                data: {
                    type: type === 'income' ? 'INCOME' : 'EXPENSE',
                    amount,
                    date: date ? new Date(date) : new Date(),
                    description,
                    source: source || 'manual',
                    refId: refId || null
                }
            });
            return res.status(201).json({ success: true, data: transaction });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании транзакции:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async deleteTransaction(req, res) {
        try {
            const id = parseInt(req.params.id);
            await prisma_1.prisma.cashTransaction.delete({
                where: { id }
            });
            return res.json({ success: true });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении транзакции:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.CashRegisterController = CashRegisterController;
//# sourceMappingURL=CashRegisterController.js.map