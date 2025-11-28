"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExpenseController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
class ExpenseController {
    static async getAll(req, res) {
        try {
            const expenses = await prisma_1.prisma.expense.findMany({
                orderBy: { date: 'desc' }
            });
            const formatted = expenses.map((e) => ({
                id: e.id,
                category: e.category,
                description: e.description,
                amount: Number(e.amount),
                date: e.date.toISOString().split('T')[0],
                paymentMethod: e.paymentMethod || 'cash',
                createdAt: e.createdAt.toISOString()
            }));
            return res.json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении расходов:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const expense = await prisma_1.prisma.expense.findUnique({
                where: { id }
            });
            if (!expense) {
                return res.status(404).json({ error: 'Расход не найден' });
            }
            return res.json({
                success: true,
                data: {
                    id: expense.id,
                    category: expense.category,
                    description: expense.description,
                    amount: Number(expense.amount),
                    date: expense.date.toISOString().split('T')[0],
                    paymentMethod: expense.paymentMethod || 'cash',
                    createdAt: expense.createdAt.toISOString()
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении расхода:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async create(req, res) {
        try {
            const { category, description, amount, date, paymentMethod } = req.body;
            if (!category || !description || !amount || !date) {
                return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
            }
            const expense = await prisma_1.prisma.expense.create({
                data: {
                    category,
                    description,
                    amount,
                    date: new Date(date),
                    paymentMethod: paymentMethod || 'cash'
                }
            });
            // Создаем транзакцию в кассе, если оплата наличными
            if (paymentMethod === 'cash') {
                await prisma_1.prisma.cashTransaction.create({
                    data: {
                        type: 'EXPENSE',
                        amount: expense.amount,
                        date: expense.date,
                        description: `Расход: ${category} - ${description}`,
                        source: 'expense',
                        refId: expense.id
                    }
                });
            }
            return res.status(201).json({ success: true, data: expense });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании расхода:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async update(req, res) {
        try {
            const id = parseInt(req.params.id);
            const updateData = req.body;
            if (updateData.date) {
                updateData.date = new Date(updateData.date);
            }
            const expense = await prisma_1.prisma.expense.update({
                where: { id },
                data: updateData
            });
            return res.json({ success: true, data: expense });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении расхода:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async delete(req, res) {
        try {
            const id = parseInt(req.params.id);
            await prisma_1.prisma.expense.delete({
                where: { id }
            });
            return res.json({ success: true });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении расхода:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.ExpenseController = ExpenseController;
//# sourceMappingURL=ExpenseController.js.map