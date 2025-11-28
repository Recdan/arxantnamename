import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';

export class CashRegisterController {
    static async getBalance(req: Request, res: Response) {
        try {
            const transactions = await prisma.cashTransaction.findMany({
                orderBy: { date: 'desc' }
            });

            let balance = 0;
            transactions.forEach((t: any) => {
                if (t.type === 'INCOME') {
                    balance += Number(t.amount);
                } else {
                    balance -= Number(t.amount);
                }
            });

            const formatted = transactions.map((t: any) => ({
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
        } catch (error: any) {
            logger.error('Ошибка при получении кассы:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async addTransaction(req: Request, res: Response) {
        try {
            const { type, amount, date, description, source, refId } = req.body;

            if (!type || !amount || !description) {
                return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
            }

            const transaction = await prisma.cashTransaction.create({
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
        } catch (error: any) {
            logger.error('Ошибка при создании транзакции:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async deleteTransaction(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            await prisma.cashTransaction.delete({
                where: { id }
            });

            return res.json({ success: true });
        } catch (error: any) {
            logger.error('Ошибка при удалении транзакции:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

