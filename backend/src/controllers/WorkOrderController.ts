/**
 * WorkOrderController
 * REST API контроллеры для заказ-нарядов
 */

import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { WorkOrderService as WorkOrderDomainService } from '../services/WorkOrderService';
import { cacheService } from '../services/CacheService';
import { CacheKeys } from '../utils/cacheKeys';
import { ActivityLogService } from '../services/ActivityLogService';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../utils/prisma';

// TTL для кэша (в секундах)
const CACHE_TTL = {
    WORK_ORDER: 300, // 5 минут
    WORK_ORDERS_LIST: 60, // 1 минута
    USER: 600, // 10 минут
    VEHICLE: 600, // 10 минут
    INVENTORY: 300 // 5 минут
};

export class WorkOrderController {
    /**
     * GET /api/work-orders
     * Получить все заказ-наряды
     */
    static async getAll(req: Request, res: Response) {
        try {
            // Получаем информацию о текущем пользователе из запроса
            const userId = (req as any).user?.id;
            const userRole = (req as any).user?.role;

            // Если пользователь - клиент, показываем только его заказ-наряды
            const whereClause: any = {};
            if (userRole === 'CLIENT' && userId) {
                whereClause.clientId = userId;
            }

            // Генерируем ключ кэша
            const cacheKey = CacheKeys.workOrders({
                status: req.query.status as string,
                clientId: whereClause.clientId
            });

            // Пытаемся получить из кэша
            const cached = await cacheService.get<{ success: boolean; data: any[] }>(cacheKey);
            if (cached) {
                logger.debug('Заказ-наряды получены из кэша', { cacheKey });
                return res.json(cached);
            }

            const workOrders = await prisma.workOrder.findMany({
                where: whereClause,
                include: {
                    client: {
                        select: { id: true, name: true, email: true, phone: true }
                    },
                    vehicle: true,
                    employee: {
                        select: { id: true, name: true, position: true }
                    },
                    services: {
                        include: {
                            service: true
                        }
                    },
                    parts: {
                        include: {
                            inventoryItem: true
                        }
                    }
                },
                orderBy: { createdAt: 'desc' }
            });

            // Преобразуем данные для фронтенда
            const statusMap: { [key: string]: string } = {
                'NEW': 'Новая',
                'IN_PROGRESS': 'В работе',
                'AWAITING_PARTS': 'Ожидает запчастей',
                'READY_FOR_PICKUP': 'Готов к выдаче',
                'COMPLETED': 'Завершено',
                'UNPAID': 'Не оплачен',
                'CANCELLED': 'Отменено'
            };

            const formattedOrders = workOrders.map((order: any) => ({
                id: order.id,
                orderNumber: order.orderNumber,
                clientId: order.clientId,
                clientName: order.clientName,
                vehicleId: order.vehicleId,
                description: order.description || '',
                recommendations: order.recommendations || '',
                status: statusMap[order.status] || 'Новая',
                createdAt: order.createdAt.toISOString().split('T')[0],
                scheduledDate: order.scheduledDate?.toISOString().split('T')[0],
                scheduledTime: order.scheduledTime,
                completedAt: order.completedAt?.toISOString(),
                services: order.services.map((s: any) => ({
                    id: s.serviceId || s.id,
                    name: s.name,
                    code: s.code,
                    description: s.description,
                    quantity: s.quantity,
                    coefficient: s.coefficient,
                    price: Number(s.price),
                    pricingType: s.pricingType,
                    standardHours: s.standardHours ? Number(s.standardHours) : undefined,
                    discount: s.discount
                })),
                parts: order.parts.map((p: any) => ({
                    id: p.inventoryItemId || p.id,
                    name: p.name,
                    quantity: p.quantity,
                    price: Number(p.sellingPrice),
                    costPrice: Number(p.costPrice),
                    discount: p.discount,
                    unit: p.unit
                })),
                totalPrice: Number(order.totalPrice),
                paidAmount: Number(order.paidAmount || 0),
                remainingAmount: Number(order.remainingAmount || order.totalPrice),
                employeeId: order.employeeId,
                managerId: order.managerId,
                serviceDiscount: Number(order.serviceDiscount),
                partsDiscount: Number(order.partsDiscount),
                paymentMethod: order.paymentMethod || 'cash',
                isLegalEntity: order.isLegalEntity || false
            }));

            return res.json({ success: true, data: formattedOrders });
        } catch (error: any) {
            logger.error('Ошибка при получении заказ-нарядов:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/work-orders/:id
     * Получить заказ-наряд по ID
     */
    static async getById(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const workOrder = await prisma.workOrder.findUnique({
                where: { id },
                include: {
                    client: {
                        select: { id: true, name: true, email: true, phone: true }
                    },
                    vehicle: true,
                    employee: {
                        select: { id: true, name: true, position: true }
                    },
                    services: {
                        include: {
                            service: true
                        }
                    },
                    parts: {
                        include: {
                            inventoryItem: true
                        }
                    }
                }
            });

            if (!workOrder) {
                return res.status(404).json({ error: 'Заказ-наряд не найден' });
            }

            // Преобразуем данные для фронтенда
            const statusMap: { [key: string]: string } = {
                'NEW': 'Новая',
                'IN_PROGRESS': 'В работе',
                'AWAITING_PARTS': 'Ожидает запчастей',
                'READY_FOR_PICKUP': 'Готов к выдаче',
                'COMPLETED': 'Завершено',
                'UNPAID': 'Не оплачен',
                'CANCELLED': 'Отменено'
            };
            
            const formattedOrder = {
                id: workOrder.id,
                orderNumber: workOrder.orderNumber,
                clientId: workOrder.clientId,
                clientName: workOrder.clientName,
                vehicleId: workOrder.vehicleId,
                description: workOrder.description || '',
                recommendations: workOrder.recommendations || '',
                status: statusMap[workOrder.status] || 'Новая',
                createdAt: workOrder.createdAt.toISOString().split('T')[0],
                scheduledDate: workOrder.scheduledDate?.toISOString().split('T')[0],
                scheduledTime: workOrder.scheduledTime,
                services: workOrder.services.map((s: any) => ({
                    id: s.serviceId || s.id,
                    name: s.name,
                    code: s.code,
                    description: s.description,
                    quantity: s.quantity,
                    coefficient: s.coefficient,
                    price: Number(s.price),
                    pricingType: s.pricingType,
                    standardHours: s.standardHours ? Number(s.standardHours) : undefined,
                    discount: s.discount
                })),
                parts: workOrder.parts.map((p: any) => ({
                    id: p.inventoryItemId || p.id,
                    name: p.name,
                    quantity: p.quantity,
                    price: Number(p.sellingPrice),
                    costPrice: Number(p.costPrice),
                    discount: p.discount,
                    unit: p.unit
                })),
                totalPrice: Number(workOrder.totalPrice),
                paidAmount: Number(workOrder.paidAmount || 0),
                remainingAmount: Number(workOrder.remainingAmount || workOrder.totalPrice),
                employeeId: workOrder.employeeId,
                managerId: workOrder.managerId,
                serviceDiscount: Number(workOrder.serviceDiscount),
                partsDiscount: Number(workOrder.partsDiscount),
                paymentMethod: (workOrder as any).paymentMethod || 'cash',
                isLegalEntity: (workOrder as any).isLegalEntity || false
            };

            return res.json({ success: true, data: formattedOrder });
        } catch (error: any) {
            logger.error('Ошибка при получении заказ-наряда:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /api/work-orders
     * Создать новый заказ-наряд
     */
    static async create(req: Request, res: Response) {
        try {
            // Извлекаем только нужные поля, игнорируя лишние (например, client: { create: ... })
            const {
                orderNumber,
                clientId,
                clientName,
                vehicleId,
                employeeId,
                managerId,
                description,
                recommendations,
                status,
                scheduledDate,
                scheduledTime,
                totalPrice,
                serviceDiscount,
                partsDiscount,
                services,
                parts,
                paymentMethod,
                isLegalEntity
            } = req.body;

            // Валидация обязательных полей
            if (!orderNumber || !clientId || !vehicleId) {
                return res.status(400).json({ 
                    error: 'Отсутствуют обязательные поля: orderNumber, clientId, vehicleId' 
                });
            }

            // Очищаем данные от лишних полей и исправляем опечатки
            // ВАЖНО: НЕ включаем поле 'client', только clientId
            const cleanData: any = {
                orderNumber: String(orderNumber),
                clientId: parseInt(clientId),
                clientName: clientName || 'Не указан',
                vehicleId: parseInt(vehicleId),
                employeeId: employeeId ? parseInt(employeeId) : null,
                managerId: managerId ? parseInt(managerId) : null,
                description: description || null, // description теперь опциональный
                recommendations: recommendations || null,
                status: status || 'NEW',
                scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
                scheduledTime: scheduledTime || null,
                totalPrice: totalPrice ? parseFloat(totalPrice) : 0,
                paidAmount: 0, // При создании заказ-наряда оплата = 0
                remainingAmount: totalPrice ? parseFloat(totalPrice) : 0, // Остаток = полная сумма
                serviceDiscount: serviceDiscount ? parseFloat(serviceDiscount) : 0,
                partsDiscount: partsDiscount ? parseFloat(partsDiscount) : 0,
                paymentMethod: paymentMethod || 'cash',
                isLegalEntity: isLegalEntity || false
            };

            // Подготовка данных для услуг
            if (services && Array.isArray(services) && services.length > 0) {
                cleanData.services = {
                    create: services.map((s: any) => {
                        // Исправляем опечатку serviceld -> serviceId
                        const serviceId = s.serviceId || s.serviceld || null;
                        return {
                            name: s.name || '',
                            code: s.code || null,
                            description: s.description || null,
                            quantity: s.quantity ? parseFloat(s.quantity) : 1,
                            coefficient: s.coefficient ? parseFloat(s.coefficient) : 1,
                            price: s.price ? parseFloat(s.price) : 0,
                            pricingType: s.pricingType || 'fixed',
                            standardHours: s.standardHours ? parseFloat(s.standardHours) : null,
                            discount: s.discount ? parseFloat(s.discount) : 0,
                            serviceId: serviceId ? parseInt(serviceId) : null
                        };
                    })
                };
            }

            // Подготовка данных для запчастей
            if (parts && Array.isArray(parts) && parts.length > 0) {
                cleanData.parts = {
                    create: parts.map((p: any) => ({
                        name: p.name || '',
                        quantity: p.quantity ? parseFloat(p.quantity) : 1,
                        sellingPrice: p.sellingPrice ? parseFloat(p.sellingPrice) : 0,
                        costPrice: p.costPrice ? parseFloat(p.costPrice) : 0,
                        discount: p.discount ? parseFloat(p.discount) : 0,
                        unit: p.unit || 'шт.',
                        inventoryItemId: p.inventoryItemId ? parseInt(p.inventoryItemId) : null
                    }))
                };
            }

            // Убеждаемся, что поля отношений не попало в данные (используем только ID)
            // Удаляем все поля, которые могут конфликтовать с Prisma relations
            const fieldsToRemove = ['client', 'vehicle', 'employee', 'manager'];
            fieldsToRemove.forEach(field => {
                if (cleanData[field]) {
                    delete cleanData[field];
                }
            });
            
            // Дополнительная проверка: удаляем любые поля из req.body, которые не должны быть в cleanData
            // Это защита от случайной передачи лишних полей
            const allowedFields = [
                'orderNumber', 'clientId', 'clientName', 'vehicleId', 'employeeId', 'managerId',
                'description', 'recommendations', 'status', 'scheduledDate', 'scheduledTime',
                'totalPrice', 'serviceDiscount', 'partsDiscount', 'paymentMethod', 'isLegalEntity',
                'services', 'parts'
            ];
            Object.keys(cleanData).forEach(key => {
                if (!allowedFields.includes(key)) {
                    delete cleanData[key];
                }
            });

            // Валидация статуса
            const validStatuses = ['NEW', 'IN_PROGRESS', 'AWAITING_PARTS', 'READY_FOR_PICKUP', 'COMPLETED', 'CANCELLED'];
            if (cleanData.status && !validStatuses.includes(cleanData.status)) {
                cleanData.status = 'NEW';
            }

            // Если заказ-наряд создается сразу со статусом COMPLETED, устанавливаем completedAt
            if (cleanData.status === 'COMPLETED') {
                // Если completedAt не передан явно, устанавливаем текущую дату
                if (!req.body.completedAt) {
                    cleanData.completedAt = new Date();
                } else {
                    cleanData.completedAt = new Date(req.body.completedAt);
                }
            }

            // Инвалидируем кэш списка заказ-нарядов
            await cacheService.invalidate(CacheKeys.workOrdersPattern());

            const workOrder = await prisma.workOrder.create({
                data: cleanData,
                include: {
                    client: {
                        select: { id: true, name: true, email: true, phone: true }
                    },
                    vehicle: true,
                    employee: {
                        select: { id: true, name: true, position: true }
                    },
                    services: {
                        include: {
                            service: true
                        }
                    },
                    parts: {
                        include: {
                            inventoryItem: true
                        }
                    }
                }
            });

            // Логируем создание заказ-наряда
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            ActivityLogService.logCreate(
                userId,
                'WorkOrder',
                workOrder.id,
                `Заказ-наряд #${workOrder.orderNumber}`,
                {
                    orderNumber: { new: workOrder.orderNumber },
                    status: { new: workOrder.status },
                    totalPrice: { new: Number(workOrder.totalPrice) }
                },
                ipAddress,
                userAgent
            ).catch(err => logger.error('Ошибка при логировании создания заказ-наряда:', err));

            // Преобразуем данные для фронтенда
            const statusMap: { [key: string]: string } = {
                'NEW': 'Новая',
                'IN_PROGRESS': 'В работе',
                'AWAITING_PARTS': 'Ожидает запчастей',
                'READY_FOR_PICKUP': 'Готов к выдаче',
                'COMPLETED': 'Завершено',
                'UNPAID': 'Не оплачен',
                'CANCELLED': 'Отменено'
            };
            
            const formattedOrder = {
                id: workOrder.id,
                orderNumber: workOrder.orderNumber,
                clientId: workOrder.clientId,
                clientName: workOrder.clientName,
                vehicleId: workOrder.vehicleId,
                description: workOrder.description || '',
                recommendations: workOrder.recommendations || '',
                status: statusMap[workOrder.status] || 'Новая',
                createdAt: workOrder.createdAt.toISOString().split('T')[0],
                scheduledDate: workOrder.scheduledDate?.toISOString().split('T')[0],
                scheduledTime: workOrder.scheduledTime,
                completedAt: workOrder.completedAt?.toISOString(),
                services: workOrder.services.map((s: any) => ({
                    id: s.serviceId || s.id,
                    name: s.name,
                    code: s.code,
                    description: s.description,
                    quantity: s.quantity,
                    coefficient: s.coefficient,
                    price: Number(s.price),
                    pricingType: s.pricingType,
                    standardHours: s.standardHours ? Number(s.standardHours) : undefined,
                    discount: s.discount
                })),
                parts: workOrder.parts.map((p: any) => ({
                    id: p.inventoryItemId || p.id,
                    name: p.name,
                    quantity: p.quantity,
                    price: Number(p.sellingPrice),
                    costPrice: Number(p.costPrice),
                    discount: p.discount,
                    unit: p.unit
                })),
                totalPrice: Number(workOrder.totalPrice),
                employeeId: workOrder.employeeId,
                managerId: workOrder.managerId,
                serviceDiscount: Number(workOrder.serviceDiscount),
                partsDiscount: Number(workOrder.partsDiscount),
                paymentMethod: (workOrder as any).paymentMethod || 'cash',
                isLegalEntity: (workOrder as any).isLegalEntity || false
            };

            return res.status(201).json({ success: true, data: formattedOrder });
        } catch (error: any) {
            logger.error('Ошибка при создании заказ-наряда:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * PUT /api/work-orders/:id
     * Обновить заказ-наряд
     */
    static async update(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const updateData: any = { ...req.body };

            // Преобразуем статус из формата фронтенда в формат Prisma
            const statusMapReverse: { [key: string]: string } = {
                'Новая': 'NEW',
                'В работе': 'IN_PROGRESS',
                'Ожидает запчастей': 'AWAITING_PARTS',
                'Готов к выдаче': 'READY_FOR_PICKUP',
                'Завершено': 'COMPLETED',
                'Отменено': 'CANCELLED'
            };

            if (updateData.status && statusMapReverse[updateData.status]) {
                updateData.status = statusMapReverse[updateData.status];
            }

            // Если статус изменяется на COMPLETED, автоматически устанавливаем completedAt
            if (updateData.status === 'COMPLETED') {
                // Получаем текущий заказ-наряд, чтобы проверить текущий статус
                const currentOrder = await prisma.workOrder.findUnique({
                    where: { id },
                    select: { status: true, completedAt: true }
                });

                // Если статус меняется на COMPLETED
                if (currentOrder) {
                    // Если статус действительно меняется (был не COMPLETED)
                    if (currentOrder.status !== 'COMPLETED') {
                        // Если completedAt передается явно, используем его, иначе устанавливаем текущую дату
                        if (updateData.completedAt) {
                            updateData.completedAt = new Date(updateData.completedAt);
                        } else {
                            updateData.completedAt = new Date();
                        }
                    } else {
                        // Если статус уже COMPLETED, обновляем completedAt только если он передается явно
                        if (updateData.completedAt) {
                            updateData.completedAt = new Date(updateData.completedAt);
                        } else if (!currentOrder.completedAt) {
                            // Если completedAt не был установлен ранее, устанавливаем текущую дату
                            updateData.completedAt = new Date();
                        }
                    }
                } else {
                    // Если заказ-наряд не найден, это ошибка, но обработаем gracefully
                    return res.status(404).json({ error: 'Заказ-наряд не найден' });
                }
            } else if (updateData.completedAt) {
                // Если completedAt передается отдельно (не при изменении статуса)
                updateData.completedAt = new Date(updateData.completedAt);
            } else if (updateData.status && updateData.status !== 'COMPLETED') {
                // Если статус меняется на что-то другое (не COMPLETED), сбрасываем completedAt
                const currentOrder = await prisma.workOrder.findUnique({
                    where: { id },
                    select: { status: true }
                });
                
                // Если статус был COMPLETED и меняется на другой, сбрасываем completedAt
                if (currentOrder && currentOrder.status === 'COMPLETED') {
                    updateData.completedAt = null;
                }
            }

            // Преобразуем даты если есть
            if (updateData.scheduledDate) {
                updateData.scheduledDate = new Date(updateData.scheduledDate);
            }

            // Очищаем данные от лишних полей
            const allowedFields = [
                'orderNumber', 'clientId', 'clientName', 'vehicleId', 'employeeId', 'managerId',
                'description', 'recommendations', 'status', 'scheduledDate', 'scheduledTime',
                'completedAt', 'totalPrice', 'serviceDiscount', 'partsDiscount', 
                'paymentMethod', 'isLegalEntity', 'services', 'parts'
            ];
            
            const cleanUpdateData: any = {};
            allowedFields.forEach(field => {
                if (updateData[field] !== undefined) {
                    cleanUpdateData[field] = updateData[field];
                }
            });

            // Получаем старые значения для логирования
            const oldWorkOrder = await prisma.workOrder.findUnique({
                where: { id },
                select: {
                    orderNumber: true,
                    status: true,
                    totalPrice: true,
                    description: true,
                    recommendations: true
                }
            });

            // Инвалидируем кэш конкретного заказ-наряда и списка
            const cacheKey = CacheKeys.workOrder(id);
            await cacheService.delete(cacheKey);
            await cacheService.invalidate(CacheKeys.workOrdersPattern());

            const workOrder = await prisma.workOrder.update({
                where: { id },
                data: cleanUpdateData,
                include: {
                    client: {
                        select: { id: true, name: true, email: true, phone: true }
                    },
                    vehicle: true,
                    employee: {
                        select: { id: true, name: true, position: true }
                    },
                    services: {
                        include: {
                            service: true
                        }
                    },
                    parts: {
                        include: {
                            inventoryItem: true
                        }
                    }
                }
            });

            // Преобразуем данные для фронтенда
            const statusMap: { [key: string]: string } = {
                'NEW': 'Новая',
                'IN_PROGRESS': 'В работе',
                'AWAITING_PARTS': 'Ожидает запчастей',
                'READY_FOR_PICKUP': 'Готов к выдаче',
                'COMPLETED': 'Завершено',
                'UNPAID': 'Не оплачен',
                'CANCELLED': 'Отменено'
            };
            
            const formattedOrder = {
                id: workOrder.id,
                orderNumber: workOrder.orderNumber,
                clientId: workOrder.clientId,
                clientName: workOrder.clientName,
                vehicleId: workOrder.vehicleId,
                description: workOrder.description || '',
                recommendations: workOrder.recommendations || '',
                status: statusMap[workOrder.status] || 'Новая',
                createdAt: workOrder.createdAt.toISOString().split('T')[0],
                scheduledDate: workOrder.scheduledDate?.toISOString().split('T')[0],
                scheduledTime: workOrder.scheduledTime,
                completedAt: workOrder.completedAt?.toISOString(),
                services: workOrder.services.map((s: any) => ({
                    id: s.serviceId || s.id,
                    name: s.name,
                    code: s.code,
                    description: s.description,
                    quantity: s.quantity,
                    coefficient: s.coefficient,
                    price: Number(s.price),
                    pricingType: s.pricingType,
                    standardHours: s.standardHours ? Number(s.standardHours) : undefined,
                    discount: s.discount
                })),
                parts: workOrder.parts.map((p: any) => ({
                    id: p.inventoryItemId || p.id,
                    name: p.name,
                    quantity: p.quantity,
                    price: Number(p.sellingPrice),
                    costPrice: Number(p.costPrice),
                    discount: p.discount,
                    unit: p.unit
                })),
                totalPrice: Number(workOrder.totalPrice),
                employeeId: workOrder.employeeId,
                managerId: workOrder.managerId,
                serviceDiscount: Number(workOrder.serviceDiscount),
                partsDiscount: Number(workOrder.partsDiscount),
                paymentMethod: (workOrder as any).paymentMethod || 'cash',
                isLegalEntity: (workOrder as any).isLegalEntity || false
            };

            return res.json({ success: true, data: formattedOrder });
        } catch (error: any) {
            logger.error('Ошибка при обновлении заказ-наряда:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * DELETE /api/work-orders/:id
     * Удалить заказ-наряд
     */
    static async delete(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            
            // Получаем информацию о заказ-наряде перед удалением для логирования
            const workOrder = await prisma.workOrder.findUnique({
                where: { id },
                select: { orderNumber: true }
            });

            await prisma.workOrder.delete({
                where: { id }
            });

            // Логируем удаление заказ-наряда
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            if (workOrder) {
                ActivityLogService.logDelete(
                    userId,
                    'WorkOrder',
                    id,
                    `Заказ-наряд #${workOrder.orderNumber}`,
                    ipAddress,
                    userAgent
                ).catch(err => logger.error('Ошибка при логировании удаления заказ-наряда:', err));
            }

            return res.json({ success: true, message: 'Заказ-наряд удален' });
        } catch (error: any) {
            logger.error('Ошибка при удалении заказ-наряда:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

