/**
 * VehicleController
 * REST API контроллеры для транспортных средств
 */

import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { ActivityLogService } from '../services/ActivityLogService';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../utils/prisma';

export class VehicleController {
    /**
     * GET /api/vehicles
     * Получить все транспортные средства
     */
    static async getAll(req: Request, res: Response) {
        try {
            const vehicles = await prisma.vehicle.findMany({
                include: {
                    owner: {
                        select: { id: true, name: true, email: true, phone: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            });

            return res.json({ success: true, data: vehicles });
        } catch (error: any) {
            logger.error('Ошибка при получении транспортных средств:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/vehicles/:id
     * Получить транспортное средство по ID
     */
    static async getById(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const vehicle = await prisma.vehicle.findUnique({
                where: { id },
                include: {
                    owner: {
                        select: { id: true, name: true, email: true, phone: true }
                    }
                }
            });

            if (!vehicle) {
                return res.status(404).json({ error: 'Транспортное средство не найдено' });
            }

            return res.json({ success: true, data: vehicle });
        } catch (error: any) {
            logger.error('Ошибка при получении транспортного средства:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /api/vehicles
     * Создать новое транспортное средство
     */
    static async create(req: Request, res: Response) {
        try {
            const vehicleData = req.body;
            const vehicle = await prisma.vehicle.create({
                data: vehicleData,
                include: {
                    owner: {
                        select: { id: true, name: true, email: true, phone: true }
                    }
                }
            });

            // Логируем создание транспортного средства
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            ActivityLogService.logCreate(
                userId,
                'Vehicle',
                vehicle.id,
                `${vehicle.brand} ${vehicle.model}`,
                {
                    brand: { new: vehicle.brand },
                    model: { new: vehicle.model },
                    plate: { new: vehicle.plate || null }
                },
                ipAddress,
                userAgent
            ).catch(err => logger.error('Ошибка при логировании создания ТС:', err));

            return res.status(201).json({ success: true, data: vehicle });
        } catch (error: any) {
            logger.error('Ошибка при создании транспортного средства:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * PUT /api/vehicles/:id
     * Обновить транспортное средство
     */
    static async update(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            
            // Получаем старые значения для логирования
            const oldVehicle = await prisma.vehicle.findUnique({
                where: { id },
                select: { brand: true, model: true, plate: true, year: true }
            });
            
            const updateData = req.body;

            const vehicle = await prisma.vehicle.update({
                where: { id },
                data: updateData,
                include: {
                    owner: {
                        select: { id: true, name: true, email: true, phone: true }
                    }
                }
            });

            // Логируем обновление транспортного средства
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            
            if (oldVehicle) {
                const changes: Record<string, { old?: any; new?: any }> = {};
                if (updateData.brand && oldVehicle.brand !== updateData.brand) {
                    changes.brand = { old: oldVehicle.brand, new: updateData.brand };
                }
                if (updateData.model && oldVehicle.model !== updateData.model) {
                    changes.model = { old: oldVehicle.model, new: updateData.model };
                }
                if (updateData.plate !== undefined && oldVehicle.plate !== updateData.plate) {
                    changes.plate = { old: oldVehicle.plate, new: updateData.plate };
                }
                if (updateData.year !== undefined && oldVehicle.year !== updateData.year) {
                    changes.year = { old: oldVehicle.year, new: updateData.year };
                }
                
                if (Object.keys(changes).length > 0) {
                    ActivityLogService.logUpdate(
                        userId,
                        'Vehicle',
                        vehicle.id,
                        `${vehicle.brand} ${vehicle.model}`,
                        changes,
                        ipAddress,
                        userAgent
                    ).catch(err => logger.error('Ошибка при логировании обновления ТС:', err));
                }
            }

            return res.json({ success: true, data: vehicle });
        } catch (error: any) {
            logger.error('Ошибка при обновлении транспортного средства:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * DELETE /api/vehicles/:id
     * Удалить транспортное средство
     */
    static async delete(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            
            // Получаем информацию о ТС перед удалением для логирования
            const vehicle = await prisma.vehicle.findUnique({
                where: { id },
                select: { brand: true, model: true }
            });
            
            await prisma.vehicle.delete({
                where: { id }
            });

            // Логируем удаление транспортного средства
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            if (vehicle) {
                ActivityLogService.logDelete(
                    userId,
                    'Vehicle',
                    id,
                    `${vehicle.brand} ${vehicle.model}`,
                    ipAddress,
                    userAgent
                ).catch(err => logger.error('Ошибка при логировании удаления ТС:', err));
            }

            return res.json({ success: true, message: 'Транспортное средство удалено' });
        } catch (error: any) {
            logger.error('Ошибка при удалении транспортного средства:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

