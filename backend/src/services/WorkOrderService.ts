/**
 * Сервис для работы с заказ-нарядами на бэкенде
 * Содержит бизнес-логику между контроллером и БД
 */

import { WorkOrderStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { logger } from '../utils/Logger';
import { ValidationError } from '../utils/validation';
import { cacheService } from './CacheService';
import { CacheKeys } from '../utils/cacheKeys';
import { ActivityLogService } from './ActivityLogService';
import { prisma } from '../utils/prisma';

const CACHE_TTL = {
    WORK_ORDER: 300, // 5 минут
    WORK_ORDERS_LIST: 60 // 1 минута
};

export class WorkOrderService {
    /**
     * Создать заказ-наряд с валидацией
     */
    static async create(data: {
        clientId: number;
        vehicleId: number;
        description: string;
        employeeId?: number;
        managerId?: number;
    }) {
        // Валидация клиента
        const client = await prisma.user.findUnique({
            where: { id: data.clientId }
        });
        if (!client) {
            throw new ValidationError('Клиент не найден');
        }

        // Валидация автомобиля
        const vehicle = await prisma.vehicle.findUnique({
            where: { id: data.vehicleId }
        });
        if (!vehicle) {
            throw new ValidationError('Автомобиль не найден');
        }

        // Проверка связи автомобиля и клиента
        if (vehicle.ownerId !== data.clientId) {
            throw new ValidationError('Автомобиль не принадлежит указанному клиенту');
        }

        // Создание заказ-наряда
        const workOrder = await prisma.workOrder.create({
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

        logger.info('Заказ-наряд создан', { workOrderId: workOrder.id });
        return workOrder;
    }

    /**
     * Обновить статус заказ-наряда с проверкой переходов
     */
    static async updateStatus(orderId: number, newStatus: WorkOrderStatus) {
        const order = await prisma.workOrder.findUnique({
            where: { id: orderId }
        });

        if (!order) {
            throw new ValidationError('Заказ-наряд не найден');
        }

        // Проверка допустимости перехода статуса
        const allowedTransitions: Record<string, string[]> = {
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
            throw new ValidationError(
                `Невозможно изменить статус с "${currentStatus}" на "${newStatus}"`
            );
        }

        // Обновление статуса
        const updated = await prisma.workOrder.update({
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
        await cacheService.delete(CacheKeys.workOrder(orderId));
        await cacheService.invalidate(CacheKeys.workOrdersPattern());

        logger.info('Статус заказ-наряда обновлен', { 
            orderId, 
            oldStatus: currentStatus, 
            newStatus 
        });

        // Логируем изменение статуса (если метод вызывается напрямую, без контроллера)
        // В контроллере также есть логирование, но это обеспечивает логирование при прямом вызове
        try {
            const orderNumber = updated.orderNumber || `#${orderId}`;
            ActivityLogService.logStatusChange(
                null, // userId будет установлен в контроллере, если доступен
                'WorkOrder',
                orderId,
                `Заказ-наряд ${orderNumber}`,
                currentStatus,
                newStatus,
                undefined,
                undefined
            ).catch(err => logger.error('Ошибка при логировании изменения статуса в сервисе:', err));
        } catch (err) {
            // Игнорируем ошибки логирования, чтобы не прерывать основную операцию
            logger.warn('Не удалось залогировать изменение статуса:', err);
        }

        return updated;
    }

    /**
     * Генерация номера заказ-наряда
     */
    private static async generateOrderNumber(): Promise<string> {
        const year = new Date().getFullYear();
        const count = await prisma.workOrder.count({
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
    static async calculateTotalPrice(orderId: number): Promise<number> {
        const order = await prisma.workOrder.findUnique({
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
            throw new ValidationError('Заказ-наряд не найден');
        }

        // Вспомогательная функция для конвертации Decimal в number
        const toNumber = (value: any): number => {
            if (value === null || value === undefined) return 0;
            if (typeof value === 'number') return value;
            if (typeof value === 'string') return parseFloat(value) || 0;
            if (typeof value === 'object' && 'toNumber' in value) {
                return (value as any).toNumber();
            }
            return Number(value) || 0;
        };

        let total = 0;

        // Сумма услуг
        const servicesTotal = order.services.reduce((sum: number, service: any) => {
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
        const partsTotal = order.parts.reduce((sum: number, part: any) => {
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
        
        await prisma.workOrder.update({
            where: { id: orderId },
            data: { 
                totalPrice: total,
                remainingAmount: total - paidAmount
            }
        });

        return Math.max(0, total);
    }
}

