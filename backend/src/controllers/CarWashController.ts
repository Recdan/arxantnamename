/**
 * CarWashController
 * REST API контроллеры для заказов на мойку
 */

import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';

export class CarWashController {
    /**
     * GET /api/car-wash
     * Получить все заказы на мойку
     */
    static async getAll(req: Request, res: Response) {
        try {
            const orders = await prisma.carWashOrder.findMany({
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
            const statusMap: { [key: string]: string } = {
                'SCHEDULED': 'Записано',
                'IN_PROGRESS': 'В работе',
                'READY': 'Готово',
                'COMPLETED': 'Завершено'
            };
            
            const formattedOrders = orders.map((order: any) => ({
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
        } catch (error: any) {
            logger.error('Ошибка при получении заказов на мойку:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/car-wash/:id
     * Получить заказ на мойку по ID
     */
    static async getById(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const order = await prisma.carWashOrder.findUnique({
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
            const statusMap: { [key: string]: string } = {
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
        } catch (error: any) {
            logger.error('Ошибка при получении заказа на мойку:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /api/car-wash
     * Создать новый заказ на мойку
     */
    static async create(req: Request, res: Response) {
        try {
            const orderData = req.body;

            // Генерируем номер заказа, если не указан
            if (!orderData.orderNumber) {
                const lastOrder = await prisma.carWashOrder.findFirst({
                    orderBy: { id: 'desc' }
                });
                const nextNumber = lastOrder ? parseInt(lastOrder.orderNumber.replace('CW-', '')) + 1 : 1;
                orderData.orderNumber = `CW-${nextNumber.toString().padStart(6, '0')}`;
            }

            // Преобразуем данные для Prisma
            const prismaData: any = {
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

            const order = await prisma.carWashOrder.create({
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
            const statusMap: { [key: string]: string } = {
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
        } catch (error: any) {
            logger.error('Ошибка при создании заказа на мойку:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * PUT /api/car-wash/:id
     * Обновить заказ на мойку
     */
    static async update(req: Request, res: Response) {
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

            const order = await prisma.carWashOrder.update({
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
            const statusMap: { [key: string]: string } = {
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
        } catch (error: any) {
            logger.error('Ошибка при обновлении заказа на мойку:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * DELETE /api/car-wash/:id
     * Удалить заказ на мойку
     */
    static async delete(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            await prisma.carWashOrder.delete({
                where: { id }
            });

            return res.json({ success: true, message: 'Заказ на мойку удален' });
        } catch (error: any) {
            logger.error('Ошибка при удалении заказа на мойку:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

