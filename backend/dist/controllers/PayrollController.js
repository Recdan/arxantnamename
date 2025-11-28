"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PayrollController = void 0;
const Logger_1 = require("../utils/Logger");
const client_1 = require("@prisma/client");
const prisma_1 = require("../utils/prisma");
class PayrollController {
    // ============================================
    // EmployeePayrollSettings
    // ============================================
    static async createEmployeeSettings(req, res) {
        try {
            const { employeeId, position, baseSalary, salesCommissionRate, serviceCommissionRate, standardHourRate, isActive } = req.body;
            const settings = await prisma_1.prisma.payrollEmployeeSettings.create({
                data: {
                    employeeId: parseInt(employeeId),
                    position,
                    baseSalary: parseFloat(baseSalary),
                    salesCommissionRate: parseFloat(salesCommissionRate),
                    serviceCommissionRate: parseFloat(serviceCommissionRate),
                    standardHourRate: standardHourRate ? parseFloat(standardHourRate) : null,
                    isActive: isActive ?? true,
                },
            });
            res.status(201).json(settings);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании настроек зарплаты сотрудника:', error);
            res.status(500).json({ message: 'Ошибка при создании настроек зарплаты сотрудника', error: error.message });
        }
    }
    static async getAllEmployeeSettings(req, res) {
        try {
            const settings = await prisma_1.prisma.payrollEmployeeSettings.findMany();
            res.status(200).json(settings);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении всех настроек зарплаты сотрудников:', error);
            res.status(500).json({ message: 'Ошибка при получении всех настроек зарплаты сотрудников', error: error.message });
        }
    }
    static async getEmployeeSettingsById(req, res) {
        try {
            const { id } = req.params;
            const settings = await prisma_1.prisma.payrollEmployeeSettings.findUnique({
                where: { id: parseInt(id) },
            });
            if (!settings) {
                return res.status(404).json({ message: 'Настройки зарплаты не найдены' });
            }
            res.status(200).json(settings);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении настроек зарплаты сотрудника по ID:', error);
            res.status(500).json({ message: 'Ошибка при получении настроек зарплаты сотрудника по ID', error: error.message });
        }
    }
    static async getEmployeeSettingsByEmployeeId(req, res) {
        try {
            const { employeeId } = req.params;
            const settings = await prisma_1.prisma.payrollEmployeeSettings.findUnique({
                where: { employeeId: parseInt(employeeId) },
            });
            if (!settings) {
                return res.status(404).json({ message: 'Настройки зарплаты для данного сотрудника не найдены' });
            }
            res.status(200).json(settings);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении настроек зарплаты сотрудника по employeeId:', error);
            res.status(500).json({ message: 'Ошибка при получении настроек зарплаты сотрудника по employeeId', error: error.message });
        }
    }
    static async updateEmployeeSettings(req, res) {
        try {
            const { id } = req.params;
            const { position, baseSalary, salesCommissionRate, serviceCommissionRate, standardHourRate, isActive } = req.body;
            const updatedSettings = await prisma_1.prisma.payrollEmployeeSettings.update({
                where: { id: parseInt(id) },
                data: {
                    position,
                    baseSalary: parseFloat(baseSalary),
                    salesCommissionRate: parseFloat(salesCommissionRate),
                    serviceCommissionRate: parseFloat(serviceCommissionRate),
                    standardHourRate: standardHourRate ? parseFloat(standardHourRate) : null,
                    isActive: isActive ?? true,
                },
            });
            res.status(200).json(updatedSettings);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении настроек зарплаты сотрудника:', error);
            res.status(500).json({ message: 'Ошибка при обновлении настроек зарплаты сотрудника', error: error.message });
        }
    }
    static async deleteEmployeeSettings(req, res) {
        try {
            const { id } = req.params;
            await prisma_1.prisma.payrollEmployeeSettings.delete({
                where: { id: parseInt(id) },
            });
            res.status(204).send();
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении настроек зарплаты сотрудника:', error);
            res.status(500).json({ message: 'Ошибка при удалении настроек зарплаты сотрудника', error: error.message });
        }
    }
    // ============================================
    // PayrollPeriod
    // ============================================
    static async createPayrollPeriod(req, res) {
        try {
            const { startDate, endDate, status, totalCalculated, totalPaid } = req.body;
            const period = await prisma_1.prisma.payrollPeriod.create({
                data: {
                    startDate: new Date(startDate),
                    endDate: new Date(endDate),
                    status: status || client_1.PayrollPeriodStatus.DRAFT,
                    totalCalculated: parseFloat(totalCalculated || 0),
                    totalPaid: parseFloat(totalPaid || 0),
                },
            });
            res.status(201).json(period);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании периода расчета зарплаты:', error);
            res.status(500).json({ message: 'Ошибка при создании периода расчета зарплаты', error: error.message });
        }
    }
    static async getAllPayrollPeriods(req, res) {
        try {
            const periods = await prisma_1.prisma.payrollPeriod.findMany({
                include: { entries: true },
                orderBy: { startDate: 'desc' },
            });
            res.status(200).json(periods);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении всех периодов расчета зарплаты:', error);
            res.status(500).json({ message: 'Ошибка при получении всех периодов расчета зарплаты', error: error.message });
        }
    }
    static async getPayrollPeriodById(req, res) {
        try {
            const { id } = req.params;
            const period = await prisma_1.prisma.payrollPeriod.findUnique({
                where: { id: parseInt(id) },
                include: { entries: true },
            });
            if (!period) {
                return res.status(404).json({ message: 'Период расчета зарплаты не найден' });
            }
            res.status(200).json(period);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении периода расчета зарплаты по ID:', error);
            res.status(500).json({ message: 'Ошибка при получении периода расчета зарплаты по ID', error: error.message });
        }
    }
    static async updatePayrollPeriod(req, res) {
        try {
            const { id } = req.params;
            const { startDate, endDate, status, totalCalculated, totalPaid } = req.body;
            const updatedPeriod = await prisma_1.prisma.payrollPeriod.update({
                where: { id: parseInt(id) },
                data: {
                    startDate: startDate ? new Date(startDate) : undefined,
                    endDate: endDate ? new Date(endDate) : undefined,
                    status: status,
                    totalCalculated: totalCalculated ? parseFloat(totalCalculated) : undefined,
                    totalPaid: totalPaid ? parseFloat(totalPaid) : undefined,
                },
            });
            res.status(200).json(updatedPeriod);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении периода расчета зарплаты:', error);
            res.status(500).json({ message: 'Ошибка при обновлении периода расчета зарплаты', error: error.message });
        }
    }
    static async deletePayrollPeriod(req, res) {
        try {
            const { id } = req.params;
            await prisma_1.prisma.payrollPeriod.delete({
                where: { id: parseInt(id) },
            });
            res.status(204).send();
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении периода расчета зарплаты:', error);
            res.status(500).json({ message: 'Ошибка при удалении периода расчета зарплаты', error: error.message });
        }
    }
    // ============================================
    // PayrollEntry
    // ============================================
    static async createPayrollEntry(req, res) {
        try {
            const { payrollPeriodId, employeeId, baseSalaryPart, salesBonus, serviceBonus, deductions, totalAmount, isPaid, paymentDate, notes, relatedWorkOrders, relatedCarWashOrders } = req.body;
            const entry = await prisma_1.prisma.payrollEntry.create({
                data: {
                    payrollPeriodId: parseInt(payrollPeriodId),
                    employeeId: parseInt(employeeId),
                    baseSalaryPart: parseFloat(baseSalaryPart),
                    salesBonus: parseFloat(salesBonus),
                    serviceBonus: parseFloat(serviceBonus),
                    deductions: parseFloat(deductions),
                    totalAmount: parseFloat(totalAmount),
                    isPaid: isPaid ?? false,
                    paymentDate: paymentDate ? new Date(paymentDate) : null,
                    notes,
                    relatedWorks: {
                        create: relatedWorkOrders?.map((workOrderId) => ({
                            workOrderId,
                        })) || [],
                    },
                    relatedCarWashOrders: {
                        create: relatedCarWashOrders?.map((carWashOrderId) => ({
                            carWashOrderId,
                        })) || [],
                    },
                },
                include: {
                    relatedWorks: true,
                    relatedCarWashOrders: true,
                },
            });
            res.status(201).json(entry);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании расчетного листа:', error);
            res.status(500).json({ message: 'Ошибка при создании расчетного листа', error: error.message });
        }
    }
    static async getAllPayrollEntries(req, res) {
        try {
            const { payrollPeriodId, employeeId } = req.query;
            const where = {};
            if (payrollPeriodId)
                where.payrollPeriodId = parseInt(payrollPeriodId);
            if (employeeId)
                where.employeeId = parseInt(employeeId);
            const entries = await prisma_1.prisma.payrollEntry.findMany({
                where,
                include: {
                    employee: { select: { id: true, name: true, email: true, position: true } },
                    relatedWorks: { include: { workOrder: true } },
                    relatedCarWashOrders: { include: { carWashOrder: true } },
                },
                orderBy: { createdAt: 'desc' },
            });
            res.status(200).json(entries);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении всех расчетных листов:', error);
            res.status(500).json({ message: 'Ошибка при получении всех расчетных листов', error: error.message });
        }
    }
    static async getPayrollEntryById(req, res) {
        try {
            const { id } = req.params;
            const entry = await prisma_1.prisma.payrollEntry.findUnique({
                where: { id: parseInt(id) },
                include: {
                    employee: { select: { id: true, name: true, email: true, position: true } },
                    relatedWorks: { include: { workOrder: true } },
                    relatedCarWashOrders: { include: { carWashOrder: true } },
                },
            });
            if (!entry) {
                return res.status(404).json({ message: 'Расчетный лист не найден' });
            }
            res.status(200).json(entry);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении расчетного листа по ID:', error);
            res.status(500).json({ message: 'Ошибка при получении расчетного листа по ID', error: error.message });
        }
    }
    static async updatePayrollEntry(req, res) {
        try {
            const { id } = req.params;
            const { baseSalaryPart, salesBonus, serviceBonus, deductions, totalAmount, isPaid, paymentDate, notes, relatedWorkOrders, relatedCarWashOrders } = req.body;
            const updatedEntry = await prisma_1.prisma.payrollEntry.update({
                where: { id: parseInt(id) },
                data: {
                    baseSalaryPart: baseSalaryPart ? parseFloat(baseSalaryPart) : undefined,
                    salesBonus: salesBonus ? parseFloat(salesBonus) : undefined,
                    serviceBonus: serviceBonus ? parseFloat(serviceBonus) : undefined,
                    deductions: deductions ? parseFloat(deductions) : undefined,
                    totalAmount: totalAmount ? parseFloat(totalAmount) : undefined,
                    isPaid: isPaid,
                    paymentDate: paymentDate ? new Date(paymentDate) : undefined,
                    notes,
                    relatedWorks: {
                        deleteMany: {}, // Удаляем все существующие связи
                        create: relatedWorkOrders?.map((workOrderId) => ({
                            workOrderId,
                        })) || [],
                    },
                    relatedCarWashOrders: {
                        deleteMany: {}, // Удаляем все существующие связи
                        create: relatedCarWashOrders?.map((carWashOrderId) => ({
                            carWashOrderId,
                        })) || [],
                    },
                },
                include: {
                    relatedWorks: true,
                    relatedCarWashOrders: true,
                },
            });
            res.status(200).json(updatedEntry);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении расчетного листа:', error);
            res.status(500).json({ message: 'Ошибка при обновлении расчетного листа', error: error.message });
        }
    }
    static async deletePayrollEntry(req, res) {
        try {
            const { id } = req.params;
            await prisma_1.prisma.payrollEntry.delete({
                where: { id: parseInt(id) },
            });
            res.status(204).send();
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении расчетного листа:', error);
            res.status(500).json({ message: 'Ошибка при удалении расчетного листа', error: error.message });
        }
    }
    // ============================================
    // PayrollBonus
    // ============================================
    static async createPayrollBonus(req, res) {
        try {
            const { employeeId, amount, reason, date } = req.body;
            const bonus = await prisma_1.prisma.payrollBonus.create({
                data: {
                    employeeId: parseInt(employeeId),
                    amount: parseFloat(amount),
                    reason,
                    date: new Date(date),
                },
            });
            res.status(201).json(bonus);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании бонуса:', error);
            res.status(500).json({ message: 'Ошибка при создании бонуса', error: error.message });
        }
    }
    static async getAllPayrollBonuses(req, res) {
        try {
            const { employeeId, startDate, endDate } = req.query;
            const where = {};
            if (employeeId)
                where.employeeId = parseInt(employeeId);
            if (startDate && endDate) {
                where.date = {
                    gte: new Date(startDate),
                    lte: new Date(endDate),
                };
            }
            const bonuses = await prisma_1.prisma.payrollBonus.findMany({
                where,
                orderBy: { date: 'desc' },
            });
            res.status(200).json(bonuses);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении всех бонусов:', error);
            res.status(500).json({ message: 'Ошибка при получении всех бонусов', error: error.message });
        }
    }
    static async getPayrollBonusById(req, res) {
        try {
            const { id } = req.params;
            const bonus = await prisma_1.prisma.payrollBonus.findUnique({
                where: { id: parseInt(id) },
            });
            if (!bonus) {
                return res.status(404).json({ message: 'Бонус не найден' });
            }
            res.status(200).json(bonus);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении бонуса по ID:', error);
            res.status(500).json({ message: 'Ошибка при получении бонуса по ID', error: error.message });
        }
    }
    static async updatePayrollBonus(req, res) {
        try {
            const { id } = req.params;
            const { amount, reason, date } = req.body;
            const updatedBonus = await prisma_1.prisma.payrollBonus.update({
                where: { id: parseInt(id) },
                data: {
                    amount: amount ? parseFloat(amount) : undefined,
                    reason,
                    date: date ? new Date(date) : undefined,
                },
            });
            res.status(200).json(updatedBonus);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении бонуса:', error);
            res.status(500).json({ message: 'Ошибка при обновлении бонуса', error: error.message });
        }
    }
    static async deletePayrollBonus(req, res) {
        try {
            const { id } = req.params;
            await prisma_1.prisma.payrollBonus.delete({
                where: { id: parseInt(id) },
            });
            res.status(204).send();
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении бонуса:', error);
            res.status(500).json({ message: 'Ошибка при удалении бонуса', error: error.message });
        }
    }
    // ============================================
    // PayrollDeduction
    // ============================================
    static async createPayrollDeduction(req, res) {
        try {
            const { employeeId, amount, reason, date } = req.body;
            const deduction = await prisma_1.prisma.payrollDeduction.create({
                data: {
                    employeeId: parseInt(employeeId),
                    amount: parseFloat(amount),
                    reason,
                    date: new Date(date),
                },
            });
            res.status(201).json(deduction);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании удержания:', error);
            res.status(500).json({ message: 'Ошибка при создании удержания', error: error.message });
        }
    }
    static async getAllPayrollDeductions(req, res) {
        try {
            const { employeeId, startDate, endDate } = req.query;
            const where = {};
            if (employeeId)
                where.employeeId = parseInt(employeeId);
            if (startDate && endDate) {
                where.date = {
                    gte: new Date(startDate),
                    lte: new Date(endDate),
                };
            }
            const deductions = await prisma_1.prisma.payrollDeduction.findMany({
                where,
                orderBy: { date: 'desc' },
            });
            res.status(200).json(deductions);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении всех удержаний:', error);
            res.status(500).json({ message: 'Ошибка при получении всех удержаний', error: error.message });
        }
    }
    static async getPayrollDeductionById(req, res) {
        try {
            const { id } = req.params;
            const deduction = await prisma_1.prisma.payrollDeduction.findUnique({
                where: { id: parseInt(id) },
            });
            if (!deduction) {
                return res.status(404).json({ message: 'Удержание не найдено' });
            }
            res.status(200).json(deduction);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении удержания по ID:', error);
            res.status(500).json({ message: 'Ошибка при получении удержания по ID', error: error.message });
        }
    }
    static async updatePayrollDeduction(req, res) {
        try {
            const { id } = req.params;
            const { amount, reason, date } = req.body;
            const updatedDeduction = await prisma_1.prisma.payrollDeduction.update({
                where: { id: parseInt(id) },
                data: {
                    amount: amount ? parseFloat(amount) : undefined,
                    reason,
                    date: date ? new Date(date) : undefined,
                },
            });
            res.status(200).json(updatedDeduction);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении удержания:', error);
            res.status(500).json({ message: 'Ошибка при обновлении удержания', error: error.message });
        }
    }
    static async deletePayrollDeduction(req, res) {
        try {
            const { id } = req.params;
            await prisma_1.prisma.payrollDeduction.delete({
                where: { id: parseInt(id) },
            });
            res.status(204).send();
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении удержания:', error);
            res.status(500).json({ message: 'Ошибка при удалении удержания', error: error.message });
        }
    }
    // ============================================
    // Расчет зарплаты
    // ============================================
    static async calculatePayroll(req, res) {
        try {
            const { employeeId, periodStart, periodEnd } = req.body;
            if (!employeeId || !periodStart || !periodEnd) {
                return res.status(400).json({ message: 'Необходимо указать employeeId, periodStart и periodEnd' });
            }
            const employee = await prisma_1.prisma.user.findUnique({ where: { id: parseInt(employeeId) } });
            if (!employee) {
                return res.status(404).json({ message: 'Сотрудник не найден' });
            }
            const settings = await prisma_1.prisma.payrollEmployeeSettings.findUnique({ where: { employeeId: parseInt(employeeId) } });
            if (!settings) {
                return res.status(404).json({ message: 'Настройки зарплаты для данного сотрудника не найдены' });
            }
            const workOrders = await prisma_1.prisma.workOrder.findMany({
                where: {
                    employeeId: parseInt(employeeId),
                    status: client_1.WorkOrderStatus.COMPLETED,
                    completedAt: {
                        gte: new Date(periodStart),
                        lte: new Date(periodEnd),
                    },
                },
                include: {
                    parts: { include: { inventoryItem: true } },
                    services: true,
                },
            });
            const carWashOrders = await prisma_1.prisma.carWashOrder.findMany({
                where: {
                    employeeId: parseInt(employeeId),
                    status: 'COMPLETED', // Предполагаем, что у CarWashOrder есть статус
                    completedAt: {
                        gte: new Date(periodStart),
                        lte: new Date(periodEnd),
                    },
                },
            });
            const bonuses = await prisma_1.prisma.payrollBonus.findMany({
                where: {
                    employeeId: parseInt(employeeId),
                    date: {
                        gte: new Date(periodStart),
                        lte: new Date(periodEnd),
                    },
                },
            });
            const deductions = await prisma_1.prisma.payrollDeduction.findMany({
                where: {
                    employeeId: parseInt(employeeId),
                    date: {
                        gte: new Date(periodStart),
                        lte: new Date(periodEnd),
                    },
                },
            });
            // Простой расчет зарплаты (можно расширить)
            const baseSalary = Number(settings.baseSalary);
            // Фильтруем заказ-наряды сотрудника за период
            const employeeWorkOrders = workOrders.filter((order) => order.employeeId === parseInt(employeeId) &&
                order.status === 'COMPLETED' &&
                order.completedAt >= periodStart &&
                order.completedAt <= periodEnd);
            // Рассчитываем бонусы
            let salesBonus = 0;
            let serviceBonus = 0;
            employeeWorkOrders.forEach((order) => {
                // Бонус с продаж (от общей суммы заказа)
                salesBonus += (order.totalPrice * Number(settings.salesCommissionRate)) / 100;
                // Бонус с услуг
                if (order.services) {
                    order.services.forEach((service) => {
                        serviceBonus += (service.price * Number(settings.serviceCommissionRate)) / 100;
                    });
                }
            });
            const totalAmount = baseSalary + salesBonus + serviceBonus;
            const calculationResult = {
                employeeId: parseInt(employeeId),
                baseSalary,
                salesBonus,
                serviceBonus,
                carWashBonus: 0, // Можно добавить расчет
                standardHoursBonus: 0, // Можно добавить расчет
                totalAmount,
                relatedWorkOrders: employeeWorkOrders.map((order) => order.id),
                relatedCarWashOrders: carWashOrders.map((order) => order.id),
                workOrders: employeeWorkOrders.map((order) => ({
                    id: order.id,
                    orderNumber: order.orderNumber,
                    totalPrice: order.totalPrice,
                    serviceBonus: (order.totalPrice * Number(settings.salesCommissionRate)) / 100,
                    partsBonus: 0 // Можно добавить расчет бонуса с запчастей
                }))
            };
            res.status(200).json(calculationResult);
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при расчете зарплаты:', error);
            res.status(500).json({ message: 'Ошибка при расчете зарплаты', error: error.message });
        }
    }
}
exports.PayrollController = PayrollController;
//# sourceMappingURL=PayrollController.js.map