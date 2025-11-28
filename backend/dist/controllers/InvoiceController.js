"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
const statusMap = {
    'DRAFT': 'Выставлен',
    'SENT': 'Выставлен',
    'PAID': 'Оплачен',
    'OVERDUE': 'Просрочен',
    'CANCELLED': 'Отменен'
};
const statusMapReverse = {
    'Выставлен': 'SENT',
    'Оплачен': 'PAID',
    'Просрочен': 'OVERDUE',
    'Отменен': 'CANCELLED',
    'Черновик': 'DRAFT',
    'Отправлен': 'SENT'
};
class InvoiceController {
    static async getAll(req, res) {
        try {
            const invoices = await prisma_1.prisma.invoice.findMany({
                include: {
                    services: true,
                    parts: true
                },
                orderBy: { issueDate: 'desc' }
            });
            const formatted = invoices.map((i) => ({
                id: i.id,
                invoiceNumber: i.invoiceNumber,
                clientId: i.clientId || undefined,
                clientName: i.clientName,
                workOrderId: i.workOrderId || undefined,
                services: i.services.map((s) => ({
                    id: s.id,
                    name: s.name,
                    quantity: Number(s.quantity),
                    price: Number(s.price),
                    total: Number(s.total),
                    serviceId: s.serviceId || undefined
                })),
                parts: i.parts.map((p) => ({
                    id: p.id,
                    name: p.name,
                    quantity: Number(p.quantity),
                    price: Number(p.price),
                    total: Number(p.total),
                    inventoryItemId: p.inventoryItemId || undefined
                })),
                subtotal: Number(i.subtotal || 0),
                discount: Number(i.discount || 0),
                total: Number(i.totalAmount),
                status: statusMap[i.status] || 'Выставлен',
                createdAt: i.createdAt.toISOString().split('T')[0],
                dueDate: i.dueDate?.toISOString().split('T')[0],
                paidAt: i.paidDate?.toISOString(),
                paymentMethod: i.paymentMethod || 'cash',
                notes: i.notes || '',
                accountNumber: i.accountNumber || undefined
            }));
            return res.json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении счетов:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const invoice = await prisma_1.prisma.invoice.findUnique({
                where: { id },
                include: {
                    services: true,
                    parts: true
                }
            });
            if (!invoice) {
                return res.status(404).json({ error: 'Счет не найден' });
            }
            return res.json({
                success: true,
                data: {
                    id: invoice.id,
                    invoiceNumber: invoice.invoiceNumber,
                    clientId: invoice.clientId || undefined,
                    clientName: invoice.clientName,
                    workOrderId: invoice.workOrderId || undefined,
                    services: invoice.services.map((s) => ({
                        id: s.id,
                        name: s.name,
                        quantity: Number(s.quantity),
                        price: Number(s.price),
                        total: Number(s.total),
                        serviceId: s.serviceId || undefined
                    })),
                    parts: invoice.parts.map((p) => ({
                        id: p.id,
                        name: p.name,
                        quantity: Number(p.quantity),
                        price: Number(p.price),
                        total: Number(p.total),
                        inventoryItemId: p.inventoryItemId || undefined
                    })),
                    subtotal: Number(invoice.subtotal || 0),
                    discount: Number(invoice.discount || 0),
                    total: Number(invoice.totalAmount),
                    status: statusMap[invoice.status] || 'Выставлен',
                    createdAt: invoice.createdAt.toISOString().split('T')[0],
                    dueDate: invoice.dueDate?.toISOString().split('T')[0],
                    paidAt: invoice.paidDate?.toISOString(),
                    paymentMethod: invoice.paymentMethod || 'cash',
                    notes: invoice.notes || '',
                    accountNumber: invoice.accountNumber || undefined
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении счета:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async create(req, res) {
        try {
            const { invoiceNumber, clientId, clientName, workOrderId, services = [], parts = [], subtotal = 0, discount = 0, total, status, createdAt, dueDate, paymentMethod, notes, accountNumber } = req.body;
            if (!invoiceNumber || !clientName || !total) {
                return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
            }
            // Вычисляем subtotal если не передан
            const calculatedSubtotal = subtotal || (services.reduce((sum, s) => sum + (Number(s.total) || 0), 0) +
                parts.reduce((sum, p) => sum + (Number(p.total) || 0), 0));
            // Вычисляем total если не передан
            const calculatedTotal = total || (calculatedSubtotal * (1 - (discount || 0) / 100));
            const invoice = await prisma_1.prisma.invoice.create({
                data: {
                    invoiceNumber,
                    clientId: clientId || null,
                    clientName,
                    workOrderId: workOrderId || null,
                    subtotal: calculatedSubtotal,
                    discount: discount || 0,
                    totalAmount: calculatedTotal,
                    status: (statusMapReverse[status] || 'SENT'),
                    issueDate: createdAt ? new Date(createdAt) : new Date(),
                    dueDate: dueDate ? new Date(dueDate) : null,
                    paymentMethod: paymentMethod || 'cash',
                    notes: notes || null,
                    accountNumber: accountNumber || null,
                    services: {
                        create: services.map((s) => ({
                            serviceId: s.serviceId && s.serviceId < 1000000 ? s.serviceId : null,
                            name: s.name,
                            quantity: s.quantity || 1,
                            price: s.price || 0,
                            total: s.total || (s.quantity * s.price)
                        }))
                    },
                    parts: {
                        create: parts.map((p) => ({
                            inventoryItemId: p.inventoryItemId && p.inventoryItemId < 1000000 ? p.inventoryItemId : null,
                            name: p.name,
                            quantity: p.quantity || 1,
                            price: p.price || 0,
                            total: p.total || (p.quantity * p.price)
                        }))
                    }
                },
                include: {
                    services: true,
                    parts: true
                }
            });
            // Форматируем ответ для фронтенда
            const formatted = {
                id: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                clientId: invoice.clientId || undefined,
                clientName: invoice.clientName,
                workOrderId: invoice.workOrderId || undefined,
                services: invoice.services.map((s) => ({
                    id: s.id,
                    name: s.name,
                    quantity: Number(s.quantity),
                    price: Number(s.price),
                    total: Number(s.total),
                    serviceId: s.serviceId || undefined
                })),
                parts: invoice.parts.map((p) => ({
                    id: p.id,
                    name: p.name,
                    quantity: Number(p.quantity),
                    price: Number(p.price),
                    total: Number(p.total),
                    inventoryItemId: p.inventoryItemId || undefined
                })),
                subtotal: Number(invoice.subtotal || 0),
                discount: Number(invoice.discount || 0),
                total: Number(invoice.totalAmount),
                status: statusMap[invoice.status] || 'Выставлен',
                createdAt: invoice.createdAt.toISOString().split('T')[0],
                dueDate: invoice.dueDate?.toISOString().split('T')[0],
                paidAt: invoice.paidDate?.toISOString(),
                paymentMethod: invoice.paymentMethod || 'cash',
                notes: invoice.notes || '',
                accountNumber: invoice.accountNumber || undefined
            };
            return res.status(201).json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании счета:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async update(req, res) {
        try {
            const id = parseInt(req.params.id);
            const updateData = { ...req.body };
            // Обрабатываем статус
            if (updateData.status) {
                updateData.status = (statusMapReverse[updateData.status] || 'SENT');
            }
            // Обрабатываем даты
            if (updateData.createdAt) {
                updateData.issueDate = new Date(updateData.createdAt);
                delete updateData.createdAt;
            }
            if (updateData.dueDate) {
                updateData.dueDate = new Date(updateData.dueDate);
            }
            if (updateData.paidAt) {
                updateData.paidDate = new Date(updateData.paidAt);
                delete updateData.paidAt;
            }
            // Автоматически устанавливаем paidDate при статусе PAID
            if (updateData.status === 'PAID' && !updateData.paidDate) {
                updateData.paidDate = new Date();
            }
            // Вычисляем subtotal и total если есть services и parts
            if (updateData.services || updateData.parts) {
                const services = updateData.services || [];
                const parts = updateData.parts || [];
                updateData.subtotal = updateData.subtotal || (services.reduce((sum, s) => sum + (Number(s.total) || 0), 0) +
                    parts.reduce((sum, p) => sum + (Number(p.total) || 0), 0));
                updateData.totalAmount = updateData.total || (updateData.subtotal * (1 - (updateData.discount || 0) / 100));
                delete updateData.total;
            }
            // Очищаем данные от лишних полей
            const allowedFields = [
                'invoiceNumber', 'clientId', 'clientName', 'workOrderId',
                'subtotal', 'discount', 'totalAmount', 'status',
                'issueDate', 'dueDate', 'paidDate', 'paymentMethod',
                'notes', 'accountNumber'
            ];
            const cleanUpdateData = {};
            allowedFields.forEach(field => {
                if (updateData[field] !== undefined) {
                    cleanUpdateData[field] = updateData[field];
                }
            });
            // Обновляем services и parts отдельно
            if (updateData.services) {
                // Удаляем старые services
                await prisma_1.prisma.invoiceService.deleteMany({
                    where: { invoiceId: id }
                });
                // Создаем новые services
                await prisma_1.prisma.invoiceService.createMany({
                    data: updateData.services.map((s) => ({
                        invoiceId: id,
                        serviceId: s.serviceId && s.serviceId < 1000000 ? s.serviceId : null,
                        name: s.name,
                        quantity: s.quantity || 1,
                        price: s.price || 0,
                        total: s.total || (s.quantity * s.price)
                    }))
                });
            }
            if (updateData.parts) {
                // Удаляем старые parts
                await prisma_1.prisma.invoicePart.deleteMany({
                    where: { invoiceId: id }
                });
                // Создаем новые parts
                await prisma_1.prisma.invoicePart.createMany({
                    data: updateData.parts.map((p) => ({
                        invoiceId: id,
                        inventoryItemId: p.inventoryItemId && p.inventoryItemId < 1000000 ? p.inventoryItemId : null,
                        name: p.name,
                        quantity: p.quantity || 1,
                        price: p.price || 0,
                        total: p.total || (p.quantity * p.price)
                    }))
                });
            }
            const invoice = await prisma_1.prisma.invoice.update({
                where: { id },
                data: cleanUpdateData,
                include: {
                    services: true,
                    parts: true
                }
            });
            // Форматируем ответ для фронтенда
            const formatted = {
                id: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                clientId: invoice.clientId || undefined,
                clientName: invoice.clientName,
                workOrderId: invoice.workOrderId || undefined,
                services: invoice.services.map((s) => ({
                    id: s.id,
                    name: s.name,
                    quantity: Number(s.quantity),
                    price: Number(s.price),
                    total: Number(s.total),
                    serviceId: s.serviceId || undefined
                })),
                parts: invoice.parts.map((p) => ({
                    id: p.id,
                    name: p.name,
                    quantity: Number(p.quantity),
                    price: Number(p.price),
                    total: Number(p.total),
                    inventoryItemId: p.inventoryItemId || undefined
                })),
                subtotal: Number(invoice.subtotal || 0),
                discount: Number(invoice.discount || 0),
                total: Number(invoice.totalAmount),
                status: statusMap[invoice.status] || 'Выставлен',
                createdAt: invoice.createdAt.toISOString().split('T')[0],
                dueDate: invoice.dueDate?.toISOString().split('T')[0],
                paidAt: invoice.paidDate?.toISOString(),
                paymentMethod: invoice.paymentMethod || 'cash',
                notes: invoice.notes || '',
                accountNumber: invoice.accountNumber || undefined
            };
            return res.json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении счета:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async delete(req, res) {
        try {
            const id = parseInt(req.params.id);
            await prisma_1.prisma.invoice.delete({
                where: { id }
            });
            return res.json({ success: true });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении счета:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.InvoiceController = InvoiceController;
//# sourceMappingURL=InvoiceController.js.map