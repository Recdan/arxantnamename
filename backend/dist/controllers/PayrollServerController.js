"use strict";
/**
 * PayrollServerController
 * REST API контроллеры для зарплатного модуля (серверная версия)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PayrollServerController = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
class PayrollServerController {
    /**
     * GET /api/payroll-server/periods
     * Получить все периоды зарплаты
     */
    static async getAllPeriods(req, res) {
        try {
            if (!req.user || (req.user.role !== 'ADMIN' && req.user.role !== 'EMPLOYEE')) {
                return res.status(403).json({ error: 'Недостаточно прав доступа' });
            }
            const periods = await prisma.payrollPeriod.findMany({
                include: {
                    entries: {
                        include: {
                            employee: {
                                select: {
                                    id: true,
                                    name: true,
                                    email: true,
                                    position: true
                                }
                            }
                        }
                    }
                },
                orderBy: { startDate: 'desc' }
            });
            return res.json({
                success: true,
                data: periods
            });
        }
        catch (error) {
            console.error('Ошибка при получении периодов зарплаты:', error);
            return res.status(500).json({ error: 'Ошибка при получении периодов' });
        }
    }
    /**
     * POST /api/payroll-server/periods
     * Создать новый период зарплаты
     */
    static async createPeriod(req, res) {
        try {
            if (!req.user || req.user.role !== 'ADMIN') {
                return res.status(403).json({ error: 'Недостаточно прав доступа' });
            }
            const { startDate, endDate } = req.body;
            if (!startDate || !endDate) {
                return res.status(400).json({ error: 'Даты начала и окончания обязательны' });
            }
            const period = await prisma.payrollPeriod.create({
                data: {
                    startDate: new Date(startDate),
                    endDate: new Date(endDate)
                }
            });
            return res.json({
                success: true,
                data: period
            });
        }
        catch (error) {
            console.error('Ошибка при создании периода:', error);
            return res.status(500).json({ error: 'Ошибка при создании периода' });
        }
    }
    /**
     * GET /api/payroll-server/entries
     * Получить все записи зарплаты
     */
    static async getAllEntries(req, res) {
        try {
            if (!req.user || (req.user.role !== 'ADMIN' && req.user.role !== 'EMPLOYEE')) {
                return res.status(403).json({ error: 'Недостаточно прав доступа' });
            }
            const { periodId } = req.query;
            const where = {};
            if (periodId) {
                where.payrollPeriodId = parseInt(periodId);
            }
            const entries = await prisma.payrollEntry.findMany({
                where,
                include: {
                    employee: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            position: true
                        }
                    },
                    payrollPeriod: true,
                    relatedWorks: {
                        include: {
                            workOrder: {
                                select: {
                                    id: true,
                                    orderNumber: true,
                                    totalPrice: true,
                                    completedAt: true
                                }
                            }
                        }
                    }
                },
                orderBy: { createdAt: 'desc' }
            });
            return res.json({
                success: true,
                data: entries
            });
        }
        catch (error) {
            console.error('Ошибка при получении записей зарплаты:', error);
            return res.status(500).json({ error: 'Ошибка при получении записей' });
        }
    }
    /**
     * POST /api/payroll-server/entries
     * Создать запись зарплаты
     */
    static async createEntry(req, res) {
        try {
            if (!req.user || req.user.role !== 'ADMIN') {
                return res.status(403).json({ error: 'Недостаточно прав доступа' });
            }
            const { payrollPeriodId, employeeId, baseSalaryPart, salesBonus, serviceBonus, deductions, notes } = req.body;
            if (!payrollPeriodId || !employeeId) {
                return res.status(400).json({ error: 'ID периода и сотрудника обязательны' });
            }
            const totalAmount = (baseSalaryPart || 0) + (salesBonus || 0) + (serviceBonus || 0) - (deductions || 0);
            const entry = await prisma.payrollEntry.create({
                data: {
                    payrollPeriodId: parseInt(payrollPeriodId),
                    employeeId: parseInt(employeeId),
                    baseSalaryPart: baseSalaryPart || 0,
                    salesBonus: salesBonus || 0,
                    serviceBonus: serviceBonus || 0,
                    deductions: deductions || 0,
                    totalAmount,
                    notes
                },
                include: {
                    employee: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            position: true
                        }
                    },
                    payrollPeriod: true
                }
            });
            return res.json({
                success: true,
                data: entry
            });
        }
        catch (error) {
            if (error.code === 'P2002') {
                return res.status(400).json({ error: 'Запись для этого сотрудника в данном периоде уже существует' });
            }
            console.error('Ошибка при создании записи зарплаты:', error);
            return res.status(500).json({ error: 'Ошибка при создании записи' });
        }
    }
    /**
     * PUT /api/payroll-server/entries/:id
     * Обновить запись зарплаты
     */
    static async updateEntry(req, res) {
        try {
            if (!req.user || req.user.role !== 'ADMIN') {
                return res.status(403).json({ error: 'Недостаточно прав доступа' });
            }
            const { id } = req.params;
            const { baseSalaryPart, salesBonus, serviceBonus, deductions, isPaid, paymentDate, notes } = req.body;
            const totalAmount = (baseSalaryPart || 0) + (salesBonus || 0) + (serviceBonus || 0) - (deductions || 0);
            const entry = await prisma.payrollEntry.update({
                where: { id: parseInt(id) },
                data: {
                    baseSalaryPart: baseSalaryPart || 0,
                    salesBonus: salesBonus || 0,
                    serviceBonus: serviceBonus || 0,
                    deductions: deductions || 0,
                    totalAmount,
                    isPaid: isPaid || false,
                    paymentDate: paymentDate ? new Date(paymentDate) : null,
                    notes
                },
                include: {
                    employee: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            position: true
                        }
                    },
                    payrollPeriod: true
                }
            });
            return res.json({
                success: true,
                data: entry
            });
        }
        catch (error) {
            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Запись не найдена' });
            }
            console.error('Ошибка при обновлении записи зарплаты:', error);
            return res.status(500).json({ error: 'Ошибка при обновлении записи' });
        }
    }
    /**
     * DELETE /api/payroll-server/entries/:id
     * Удалить запись зарплаты
     */
    static async deleteEntry(req, res) {
        try {
            if (!req.user || req.user.role !== 'ADMIN') {
                return res.status(403).json({ error: 'Недостаточно прав доступа' });
            }
            const { id } = req.params;
            await prisma.payrollEntry.delete({
                where: { id: parseInt(id) }
            });
            return res.json({
                success: true,
                message: 'Запись удалена'
            });
        }
        catch (error) {
            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Запись не найдена' });
            }
            console.error('Ошибка при удалении записи зарплаты:', error);
            return res.status(500).json({ error: 'Ошибка при удалении записи' });
        }
    }
    /**
     * GET /api/payroll-server/bonuses
     * Получить все бонусы
     */
    static async getAllBonuses(req, res) {
        try {
            if (!req.user || (req.user.role !== 'ADMIN' && req.user.role !== 'EMPLOYEE')) {
                return res.status(403).json({ error: 'Недостаточно прав доступа' });
            }
            const bonuses = await prisma.payrollBonus.findMany({
                include: {
                    employee: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            position: true
                        }
                    }
                },
                orderBy: { date: 'desc' }
            });
            return res.json({
                success: true,
                data: bonuses
            });
        }
        catch (error) {
            console.error('Ошибка при получении бонусов:', error);
            return res.status(500).json({ error: 'Ошибка при получении бонусов' });
        }
    }
    /**
     * POST /api/payroll-server/bonuses
     * Создать бонус
     */
    static async createBonus(req, res) {
        try {
            if (!req.user || req.user.role !== 'ADMIN') {
                return res.status(403).json({ error: 'Недостаточно прав доступа' });
            }
            const { employeeId, amount, reason, date } = req.body;
            if (!employeeId || !amount || !reason || !date) {
                return res.status(400).json({ error: 'Все поля обязательны' });
            }
            const bonus = await prisma.payrollBonus.create({
                data: {
                    employeeId: parseInt(employeeId),
                    amount: parseFloat(amount),
                    reason,
                    date: new Date(date)
                },
                include: {
                    employee: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            position: true
                        }
                    }
                }
            });
            return res.json({
                success: true,
                data: bonus
            });
        }
        catch (error) {
            console.error('Ошибка при создании бонуса:', error);
            return res.status(500).json({ error: 'Ошибка при создании бонуса' });
        }
    }
    /**
     * GET /api/payroll-server/deductions
     * Получить все удержания
     */
    static async getAllDeductions(req, res) {
        try {
            if (!req.user || (req.user.role !== 'ADMIN' && req.user.role !== 'EMPLOYEE')) {
                return res.status(403).json({ error: 'Недостаточно прав доступа' });
            }
            const deductions = await prisma.payrollDeduction.findMany({
                include: {
                    employee: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            position: true
                        }
                    }
                },
                orderBy: { date: 'desc' }
            });
            return res.json({
                success: true,
                data: deductions
            });
        }
        catch (error) {
            console.error('Ошибка при получении удержаний:', error);
            return res.status(500).json({ error: 'Ошибка при получении удержаний' });
        }
    }
    /**
     * POST /api/payroll-server/deductions
     * Создать удержание
     */
    static async createDeduction(req, res) {
        try {
            if (!req.user || req.user.role !== 'ADMIN') {
                return res.status(403).json({ error: 'Недостаточно прав доступа' });
            }
            const { employeeId, amount, reason, date } = req.body;
            if (!employeeId || !amount || !reason || !date) {
                return res.status(400).json({ error: 'Все поля обязательны' });
            }
            const deduction = await prisma.payrollDeduction.create({
                data: {
                    employeeId: parseInt(employeeId),
                    amount: parseFloat(amount),
                    reason,
                    date: new Date(date)
                },
                include: {
                    employee: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            position: true
                        }
                    }
                }
            });
            return res.json({
                success: true,
                data: deduction
            });
        }
        catch (error) {
            console.error('Ошибка при создании удержания:', error);
            return res.status(500).json({ error: 'Ошибка при создании удержания' });
        }
    }
}
exports.PayrollServerController = PayrollServerController;
//# sourceMappingURL=PayrollServerController.js.map