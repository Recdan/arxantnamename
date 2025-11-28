"use strict";
/**
 * Сервис для работы с заказ-нарядами на бэкенде
 * Содержит бизнес-логику между контроллером и БД
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkOrderService = void 0;
const Logger_1 = require("../utils/Logger");
const validation_1 = require("../utils/validation");
const CacheService_1 = require("./CacheService");
const cacheKeys_1 = require("../utils/cacheKeys");
const ActivityLogService_1 = require("./ActivityLogService");
const prisma_1 = require("../utils/prisma");
const CACHE_TTL = {
    WORK_ORDER: 300, // 5 минут
    WORK_ORDERS_LIST: 60 // 1 минута
};
class WorkOrderService {
    /**
     * Создать заказ-наряд с валидацией
     */
    static async create(data) {
        // Валидация клиента
        const client = await prisma_1.prisma.user.findUnique({
            where: { id: data.clientId }
        });
        if (!client) {
            throw new validation_1.ValidationError('Клиент не найден');
        }
        // Валидация автомобиля
        const vehicle = await prisma_1.prisma.vehicle.findUnique({
            where: { id: data.vehicleId }
        });
        if (!vehicle) {
            throw new validation_1.ValidationError('Автомобиль не найден');
        }
        // Проверка связи автомобиля и клиента
        if (vehicle.ownerId !== data.clientId) {
            throw new validation_1.ValidationError('Автомобиль не принадлежит указанному клиенту');
        }
        // Создание заказ-наряда
        const workOrder = await prisma_1.prisma.workOrder.create({
            data: {
                clientId: data.clientId,
                clientName: client.name,
                vehicleId: data.vehicleId,
                description: data.description,
                status: 'NEW',
                employeeId: data.employeeId,
                managerId: data.managerId,
                orderNumber: await this.generateOrderNumber()
            },
            include: {
                client: true,
                vehicle: true
            }
        });
        Logger_1.logger.info('Заказ-наряд создан', { workOrderId: workOrder.id });
        return workOrder;
    }
    /**
     * Обновить статус заказ-наряда с проверкой переходов
     */
    static async updateStatus(orderId, newStatus) {
        const order = await prisma_1.prisma.workOrder.findUnique({
            where: { id: orderId }
        });
        if (!order) {
            throw new validation_1.ValidationError('Заказ-наряд не найден');
        }
        // Проверка допустимости перехода статуса
        const allowedTransitions = {
            'NEW': ['IN_PROGRESS', 'WAITING_PARTS', 'CANCELLED'],
            'IN_PROGRESS': ['WAITING_PARTS', 'READY_FOR_PICKUP', 'COMPLETED', 'UNPAID', 'CANCELLED'],
            'WAITING_PARTS': ['IN_PROGRESS', 'READY_FOR_PICKUP', 'CANCELLED'],
            'READY_FOR_PICKUP': ['COMPLETED', 'UNPAID', 'CANCELLED'],
            'COMPLETED': [],
            'UNPAID': ['COMPLETED'],
            'CANCELLED': []
        };
        const currentStatus = order.status.toString();
        if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
            throw new validation_1.ValidationError(`Невозможно изменить статус с "${currentStatus}" на "${newStatus}"`);
        }
        // Обновление статуса
        const updated = await prisma_1.prisma.workOrder.update({
            where: { id: orderId },
            data: {
                status: newStatus,
                completedAt: newStatus === 'COMPLETED' || newStatus === 'UNPAID'
                    ? new Date()
                    : undefined
            },
            include: {
                client: {
                    select: { name: true }
                }
            }
        });
        // Инвалидируем кэш
        await CacheService_1.cacheService.delete(cacheKeys_1.CacheKeys.workOrder(orderId));
        await CacheService_1.cacheService.invalidate(cacheKeys_1.CacheKeys.workOrdersPattern());
        Logger_1.logger.info('Статус заказ-наряда обновлен', {
            orderId,
            oldStatus: currentStatus,
            newStatus
        });
        // Логируем изменение статуса (если метод вызывается напрямую, без контроллера)
        // В контроллере также есть логирование, но это обеспечивает логирование при прямом вызове
        try {
            const orderNumber = updated.orderNumber || `#${orderId}`;
            ActivityLogService_1.ActivityLogService.logStatusChange(null, // userId будет установлен в контроллере, если доступен
            'WorkOrder', orderId, `Заказ-наряд ${orderNumber}`, currentStatus, newStatus, undefined, undefined).catch(err => Logger_1.logger.error('Ошибка при логировании изменения статуса в сервисе:', err));
        }
        catch (err) {
            // Игнорируем ошибки логирования, чтобы не прерывать основную операцию
            Logger_1.logger.warn('Не удалось залогировать изменение статуса:', err);
        }
        return updated;
    }
    /**
     * Генерация номера заказ-наряда
     */
    static async generateOrderNumber() {
        const year = new Date().getFullYear();
        const count = await prisma_1.prisma.workOrder.count({
            where: {
                createdAt: {
                    gte: new Date(`${year}-01-01`),
                    lt: new Date(`${year + 1}-01-01`)
                }
            }
        });
        return `${year}-${String(count + 1).padStart(5, '0')}`;
    }
    /**
     * Рассчитать итоговую стоимость заказ-наряда
     */
    static async calculateTotalPrice(orderId) {
        const order = await prisma_1.prisma.workOrder.findUnique({
            where: { id: orderId },
            include: {
                services: true,
                parts: {
                    include: {
                        inventoryItem: true
                    }
                }
            }
        });
        if (!order) {
            throw new validation_1.ValidationError('Заказ-наряд не найден');
        }
        // Вспомогательная функция для конвертации Decimal в number
        const toNumber = (value) => {
            if (value === null || value === undefined)
                return 0;
            if (typeof value === 'number')
                return value;
            if (typeof value === 'string')
                return parseFloat(value) || 0;
            if (typeof value === 'object' && 'toNumber' in value) {
                return value.toNumber();
            }
            return Number(value) || 0;
        };
        let total = 0;
        // Сумма услуг
        const servicesTotal = order.services.reduce((sum, service) => {
            const price = toNumber(service.price);
            const quantity = toNumber(service.quantity || 1);
            const coefficient = toNumber(service.coefficient || 1);
            const discount = toNumber(service.discount || 0);
            const servicePrice = price * quantity * coefficient;
            const discountAmount = servicePrice * (discount / 100);
            return sum + servicePrice - discountAmount;
        }, 0);
        const serviceDiscount = toNumber(order.serviceDiscount || 0);
        const servicesFinal = servicesTotal * (1 - Math.max(serviceDiscount, 0) / 100);
        // Сумма запчастей
        const partsTotal = order.parts.reduce((sum, part) => {
            const sellingPrice = toNumber(part.sellingPrice);
            const quantity = toNumber(part.quantity || 1);
            const discount = toNumber(part.discount || 0);
            const partPrice = sellingPrice * quantity;
            const discountAmount = partPrice * (discount / 100);
            return sum + partPrice - discountAmount;
        }, 0);
        const partsDiscount = toNumber(order.partsDiscount || 0);
        const partsFinal = partsTotal * (1 - Math.max(partsDiscount, 0) / 100);
        total = servicesFinal + partsFinal;
        // Обновляем итоговую стоимость в БД и пересчитываем remainingAmount
        const paidAmount = toNumber(order.paidAmount || 0);
        await prisma_1.prisma.workOrder.update({
            where: { id: orderId },
            data: {
                totalPrice: total,
                remainingAmount: total - paidAmount
            }
        });
        return Math.max(0, total);
    }
}
exports.WorkOrderService = WorkOrderService;
//# sourceMappingURL=WorkOrderService.js.map