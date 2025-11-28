"use strict";
/**
 * CarWashController
 * REST API контроллеры для заказов на мойку
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CarWashController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
class CarWashController {
    /**
     * GET /api/car-wash
     * Получить все заказы на мойку
     */
    static async getAll(req, res) {
        try {
            const orders = await prisma_1.prisma.carWashOrder.findMany({
                orderBy: { createdAt: 'desc' },
                include: {
                    client: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true
                        }
                    },
                    vehicle: {
                        select: {
                            id: true,
                            brand: true,
                            model: true,
                            plate: true
                        }
                    },
                    employee: {
                        select: {
                            id: true,
                            name: true
                        }
                    },
                    manager: {
                        select: {
                            id: true,
                            name: true
                        }
                    }
                }
            });
            // Преобразуем данные для фронтенда
            // Преобразуем статус из формата Prisma в формат фронтенда
            const statusMap = {
                'SCHEDULED': 'Записано',
                'IN_PROGRESS': 'В работе',
                'READY': 'Готово',
                'COMPLETED': 'Завершено'
            };
            const formattedOrders = orders.map((order) => ({
                id: order.id,
                orderNumber: order.orderNumber,
                clientId: order.clientId,
                clientName: order.clientName,
                vehicleId: order.vehicleId,
                vehicleInfo: order.vehicleInfo,
                serviceType: order.serviceType,
                price: Number(order.price),
                status: statusMap[order.status] || 'Записано',
                employeeId: order.employeeId,
                managerId: order.managerId,
                scheduledDate: order.scheduledDate?.toISOString(),
                scheduledTime: order.scheduledTime,
                completedAt: order.completedAt?.toISOString(),
                createdAt: order.createdAt.toISOString(),
                updatedAt: order.updatedAt.toISOString(),
                description: order.description
            }));
            return res.json({ success: true, data: formattedOrders });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении заказов на мойку:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * GET /api/car-wash/:id
     * Получить заказ на мойку по ID
     */
    static async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const order = await prisma_1.prisma.carWashOrder.findUnique({
                where: { id },
                include: {
                    client: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true
                        }
                    },
                    vehicle: {
                        select: {
                            id: true,
                            brand: true,
                            model: true,
                            plate: true
                        }
                    },
                    employee: {
                        select: {
                            id: true,
                            name: true
                        }
                    },
                    manager: {
                        select: {
                            id: true,
                            name: true
                        }
                    }
                }
            });
            if (!order) {
                return res.status(404).json({ error: 'Заказ на мойку не найден' });
            }
            // Преобразуем статус из формата Prisma в формат фронтенда
            const statusMap = {
                'SCHEDULED': 'Записано',
                'IN_PROGRESS': 'В работе',
                'READY': 'Готово',
                'COMPLETED': 'Завершено'
            };
            const formattedOrder = {
                id: order.id,
                orderNumber: order.orderNumber,
                clientId: order.clientId,
                clientName: order.clientName,
                vehicleId: order.vehicleId,
                vehicleInfo: order.vehicleInfo,
                serviceType: order.serviceType,
                price: Number(order.price),
                status: statusMap[order.status] || 'Записано',
                employeeId: order.employeeId,
                managerId: order.managerId,
                scheduledDate: order.scheduledDate?.toISOString(),
                scheduledTime: order.scheduledTime,
                completedAt: order.completedAt?.toISOString(),
                createdAt: order.createdAt.toISOString(),
                updatedAt: order.updatedAt.toISOString(),
                description: order.description
            };
            return res.json({ success: true, data: formattedOrder });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении заказа на мойку:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * POST /api/car-wash
     * Создать новый заказ на мойку
     */
    static async create(req, res) {
        try {
            const orderData = req.body;
            // Генерируем номер заказа, если не указан
            if (!orderData.orderNumber) {
                const lastOrder = await prisma_1.prisma.carWashOrder.findFirst({
                    orderBy: { id: 'desc' }
                });
                const nextNumber = lastOrder ? parseInt(lastOrder.orderNumber.replace('CW-', '')) + 1 : 1;
                orderData.orderNumber = `CW-${nextNumber.toString().padStart(6, '0')}`;
            }
            // Преобразуем данные для Prisma
            const prismaData = {
                orderNumber: orderData.orderNumber,
                clientId: orderData.clientId || null,
                clientName: orderData.clientName,
                vehicleId: orderData.vehicleId || null,
                vehicleInfo: orderData.vehicleInfo || null,
                serviceType: orderData.serviceType,
                price: orderData.price || 0,
                status: orderData.status || 'SCHEDULED',
                employeeId: orderData.employeeId || null,
                managerId: orderData.managerId || null,
                scheduledDate: orderData.scheduledDate ? new Date(orderData.scheduledDate) : null,
                scheduledTime: orderData.scheduledTime || null,
                description: orderData.description || null
            };
            const order = await prisma_1.prisma.carWashOrder.create({
                data: prismaData,
                include: {
                    client: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true
                        }
                    },
                    vehicle: {
                        select: {
                            id: true,
                            brand: true,
                            model: true,
                            plate: true
                        }
                    }
                }
            });
            // Преобразуем статус из формата Prisma в формат фронтенда
            const statusMap = {
                'SCHEDULED': 'Записано',
                'IN_PROGRESS': 'В работе',
                'READY': 'Готово',
                'COMPLETED': 'Завершено'
            };
            const formattedOrder = {
                id: order.id,
                orderNumber: order.orderNumber,
                clientId: order.clientId,
                clientName: order.clientName,
                vehicleId: order.vehicleId,
                vehicleInfo: order.vehicleInfo,
                serviceType: order.serviceType,
                price: Number(order.price),
                status: statusMap[order.status] || 'Записано',
                employeeId: order.employeeId,
                managerId: order.managerId,
                scheduledDate: order.scheduledDate?.toISOString(),
                scheduledTime: order.scheduledTime,
                completedAt: order.completedAt?.toISOString(),
                createdAt: order.createdAt.toISOString(),
                updatedAt: order.updatedAt.toISOString(),
                description: order.description
            };
            return res.status(201).json({ success: true, data: formattedOrder });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании заказа на мойку:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * PUT /api/car-wash/:id
     * Обновить заказ на мойку
     */
    static async update(req, res) {
        try {
            const id = parseInt(req.params.id);
            const updateData = { ...req.body };
            // Преобразуем даты
            if (updateData.scheduledDate) {
                updateData.scheduledDate = new Date(updateData.scheduledDate);
            }
            if (updateData.completedAt) {
                updateData.completedAt = new Date(updateData.completedAt);
            }
            // Преобразуем price в Decimal
            if (updateData.price !== undefined) {
                updateData.price = updateData.price;
            }
            const order = await prisma_1.prisma.carWashOrder.update({
                where: { id },
                data: updateData,
                include: {
                    client: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true
                        }
                    },
                    vehicle: {
                        select: {
                            id: true,
                            brand: true,
                            model: true,
                            plate: true
                        }
                    }
                }
            });
            // Преобразуем статус из формата Prisma в формат фронтенда
            const statusMap = {
                'SCHEDULED': 'Записано',
                'IN_PROGRESS': 'В работе',
                'READY': 'Готово',
                'COMPLETED': 'Завершено'
            };
            const formattedOrder = {
                id: order.id,
                orderNumber: order.orderNumber,
                clientId: order.clientId,
                clientName: order.clientName,
                vehicleId: order.vehicleId,
                vehicleInfo: order.vehicleInfo,
                serviceType: order.serviceType,
                price: Number(order.price),
                status: statusMap[order.status] || 'Записано',
                employeeId: order.employeeId,
                managerId: order.managerId,
                scheduledDate: order.scheduledDate?.toISOString(),
                scheduledTime: order.scheduledTime,
                completedAt: order.completedAt?.toISOString(),
                createdAt: order.createdAt.toISOString(),
                updatedAt: order.updatedAt.toISOString(),
                description: order.description
            };
            return res.json({ success: true, data: formattedOrder });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении заказа на мойку:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * DELETE /api/car-wash/:id
     * Удалить заказ на мойку
     */
    static async delete(req, res) {
        try {
            const id = parseInt(req.params.id);
            await prisma_1.prisma.carWashOrder.delete({
                where: { id }
            });
            return res.json({ success: true, message: 'Заказ на мойку удален' });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении заказа на мойку:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.CarWashController = CarWashController;
//# sourceMappingURL=CarWashController.js.map