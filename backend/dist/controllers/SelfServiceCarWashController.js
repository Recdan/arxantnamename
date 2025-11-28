"use strict";
/**
 * SelfServiceCarWashController
 * REST API контроллеры для заказов на мойку самообслуживания
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SelfServiceCarWashController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
const statusMap = {
    'ACTIVE': 'Активна',
    'COMPLETED': 'Завершена'
};
const statusMapReverse = {
    'Активна': 'ACTIVE',
    'Завершена': 'COMPLETED'
};
class SelfServiceCarWashController {
    /**
     * GET /api/self-service-car-wash
     * Получить все заказы на мойку самообслуживания
     */
    static async getAll(req, res) {
        try {
            const orders = await prisma_1.prisma.selfServiceCarWashOrder.findMany({
                orderBy: { createdAt: 'desc' }
            });
            const formatted = orders.map((order) => ({
                id: order.id,
                orderNumber: order.orderNumber,
                serviceType: order.serviceType,
                price: Number(order.price),
                status: statusMap[order.status] || 'Активна',
                paymentMethod: order.paymentMethod,
                description: order.description || '',
                createdAt: order.createdAt.toISOString().split('T')[0],
                completedAt: order.completedAt?.toISOString().split('T')[0]
            }));
            return res.json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении заказов на мойку самообслуживания:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * GET /api/self-service-car-wash/:id
     * Получить заказ по ID
     */
    static async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const order = await prisma_1.prisma.selfServiceCarWashOrder.findUnique({
                where: { id }
            });
            if (!order) {
                return res.status(404).json({ error: 'Заказ не найден' });
            }
            return res.json({
                success: true,
                data: {
                    id: order.id,
                    orderNumber: order.orderNumber,
                    serviceType: order.serviceType,
                    price: Number(order.price),
                    status: statusMap[order.status] || 'Активна',
                    paymentMethod: order.paymentMethod,
                    description: order.description || '',
                    createdAt: order.createdAt.toISOString().split('T')[0],
                    completedAt: order.completedAt?.toISOString().split('T')[0]
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении заказа:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * POST /api/self-service-car-wash
     * Создать новый заказ
     */
    static async create(req, res) {
        try {
            const { orderNumber, serviceType, price, status, paymentMethod, description } = req.body;
            if (!orderNumber || !serviceType || !price) {
                return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
            }
            const prismaStatus = (statusMapReverse[status] || 'ACTIVE');
            const order = await prisma_1.prisma.selfServiceCarWashOrder.create({
                data: {
                    orderNumber,
                    serviceType,
                    price: parseFloat(price),
                    status: prismaStatus,
                    paymentMethod: paymentMethod || 'cash',
                    description: description || null
                }
            });
            // Создаем транзакцию в кассе
            if (prismaStatus === 'ACTIVE') {
                await prisma_1.prisma.cashTransaction.create({
                    data: {
                        type: 'INCOME',
                        amount: parseFloat(price),
                        description: `Мойка самообслуживания: ${serviceType} (${orderNumber})`,
                        source: 'self_service_car_wash',
                        refId: order.id
                    }
                });
            }
            return res.status(201).json({
                success: true,
                data: {
                    id: order.id,
                    orderNumber: order.orderNumber,
                    serviceType: order.serviceType,
                    price: Number(order.price),
                    status: statusMap[order.status] || 'Активна',
                    paymentMethod: order.paymentMethod,
                    description: order.description || '',
                    createdAt: order.createdAt.toISOString().split('T')[0],
                    completedAt: order.completedAt?.toISOString().split('T')[0]
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании заказа:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * PUT /api/self-service-car-wash/:id
     * Обновить заказ
     */
    static async update(req, res) {
        try {
            const id = parseInt(req.params.id);
            const { orderNumber, serviceType, price, status, paymentMethod, description } = req.body;
            const updateData = {};
            if (orderNumber)
                updateData.orderNumber = orderNumber;
            if (serviceType)
                updateData.serviceType = serviceType;
            if (price !== undefined)
                updateData.price = parseFloat(price);
            if (status)
                updateData.status = (statusMapReverse[status] || 'ACTIVE');
            if (paymentMethod)
                updateData.paymentMethod = paymentMethod;
            if (description !== undefined)
                updateData.description = description || null;
            // Если статус меняется на "Завершена", устанавливаем completedAt
            if (status === 'Завершена') {
                updateData.completedAt = new Date();
            }
            const order = await prisma_1.prisma.selfServiceCarWashOrder.update({
                where: { id },
                data: updateData
            });
            return res.json({
                success: true,
                data: {
                    id: order.id,
                    orderNumber: order.orderNumber,
                    serviceType: order.serviceType,
                    price: Number(order.price),
                    status: statusMap[order.status] || 'Активна',
                    paymentMethod: order.paymentMethod,
                    description: order.description || '',
                    createdAt: order.createdAt.toISOString().split('T')[0],
                    completedAt: order.completedAt?.toISOString().split('T')[0]
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении заказа:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * DELETE /api/self-service-car-wash/:id
     * Удалить заказ
     */
    static async delete(req, res) {
        try {
            const id = parseInt(req.params.id);
            await prisma_1.prisma.selfServiceCarWashOrder.delete({
                where: { id }
            });
            return res.json({ success: true });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении заказа:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.SelfServiceCarWashController = SelfServiceCarWashController;
//# sourceMappingURL=SelfServiceCarWashController.js.map