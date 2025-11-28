import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';

export class ExpenseController {
    static async getAll(req: Request, res: Response) {
        try {
            const expenses = await prisma.expense.findMany({
                orderBy: { date: 'desc' }
            });

            const formatted = expenses.map((e: any) => ({
                id: e.id,
                category: e.category,
                description: e.description,
                amount: Number(e.amount),
                date: e.date.toISOString().split('T')[0],
                paymentMethod: e.paymentMethod || 'cash',
                createdAt: e.createdAt.toISOString()
            }));

            return res.json({ success: true, data: formatted });
        } catch (error: any) {
            logger.error('Ошибка при получении расходов:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async getById(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const expense = await prisma.expense.findUnique({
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
        } catch (error: any) {
            logger.error('Ошибка при получении расхода:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async create(req: Request, res: Response) {
        try {
            const { category, description, amount, date, paymentMethod } = req.body;

            if (!category || !description || !amount || !date) {
                return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
            }

            const expense = await prisma.expense.create({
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
                await prisma.cashTransaction.create({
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
        } catch (error: any) {
            logger.error('Ошибка при создании расхода:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async update(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const updateData = req.body;

            if (updateData.date) {
                updateData.date = new Date(updateData.date);
            }

            const expense = await prisma.expense.update({
                where: { id },
                data: updateData
            });

            return res.json({ success: true, data: expense });
        } catch (error: any) {
            logger.error('Ошибка при обновлении расхода:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async delete(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            await prisma.expense.delete({
                where: { id }
            });

            return res.json({ success: true });
        } catch (error: any) {
            logger.error('Ошибка при удалении расхода:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

