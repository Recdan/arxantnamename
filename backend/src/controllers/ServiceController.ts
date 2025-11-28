/**
 * ServiceController
 * REST API контроллеры для услуг
 */

import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { ActivityLogService } from '../services/ActivityLogService';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../utils/prisma';

export class ServiceController {
    /**
     * GET /api/services
     * Получить все услуги
     */
    static async getAll(req: Request, res: Response) {
        try {
            const services = await prisma.service.findMany({
                orderBy: { createdAt: 'desc' }
            });

            return res.json({ success: true, data: services });
        } catch (error: any) {
            logger.error('Ошибка при получении услуг:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/services/:id
     * Получить услугу по ID
     */
    static async getById(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const service = await prisma.service.findUnique({
                where: { id }
            });

            if (!service) {
                return res.status(404).json({ error: 'Услуга не найдена' });
            }

            return res.json({ success: true, data: service });
        } catch (error: any) {
            logger.error('Ошибка при получении услуги:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /api/services
     * Создать новую услугу
     */
    static async create(req: Request, res: Response) {
        try {
            const serviceData = req.body;
            const service = await prisma.service.create({
                data: serviceData
            });

            // Логируем создание услуги
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            ActivityLogService.logCreate(
                userId,
                'Service',
                service.id,
                service.name,
                {
                    name: { new: service.name },
                    price: { new: service.price ? Number(service.price) : null },
                    category: { new: service.category }
                },
                ipAddress,
                userAgent
            ).catch(err => logger.error('Ошибка при логировании создания услуги:', err));

            return res.status(201).json({ success: true, data: service });
        } catch (error: any) {
            logger.error('Ошибка при создании услуги:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * PUT /api/services/:id
     * Обновить услугу
     */
    static async update(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            
            // Получаем старые значения для логирования
            const oldService = await prisma.service.findUnique({
                where: { id },
                select: { name: true, price: true, category: true }
            });
            
            const updateData = req.body;

            const service = await prisma.service.update({
                where: { id },
                data: updateData
            });

            // Логируем обновление услуги
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            
            if (oldService) {
                const changes: Record<string, { old?: any; new?: any }> = {};
                if (updateData.name && oldService.name !== updateData.name) {
                    changes.name = { old: oldService.name, new: updateData.name };
                }
                if (updateData.price !== undefined && Number(oldService.price || 0) !== Number(updateData.price || 0)) {
                    changes.price = { old: Number(oldService.price || 0), new: Number(updateData.price || 0) };
                }
                if (updateData.category && oldService.category !== updateData.category) {
                    changes.category = { old: oldService.category, new: updateData.category };
                }
                
                if (Object.keys(changes).length > 0) {
                    ActivityLogService.logUpdate(
                        userId,
                        'Service',
                        service.id,
                        service.name,
                        changes,
                        ipAddress,
                        userAgent
                    ).catch(err => logger.error('Ошибка при логировании обновления услуги:', err));
                }
            }

            return res.json({ success: true, data: service });
        } catch (error: any) {
            logger.error('Ошибка при обновлении услуги:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * DELETE /api/services/:id
     * Удалить услугу
     */
    static async delete(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            
            // Получаем информацию об услуге перед удалением для логирования
            const service = await prisma.service.findUnique({
                where: { id },
                select: { name: true }
            });
            
            await prisma.service.delete({
                where: { id }
            });

            // Логируем удаление услуги
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            if (service) {
                ActivityLogService.logDelete(
                    userId,
                    'Service',
                    id,
                    service.name,
                    ipAddress,
                    userAgent
                ).catch(err => logger.error('Ошибка при логировании удаления услуги:', err));
            }

            return res.json({ success: true, message: 'Услуга удалена' });
        } catch (error: any) {
            logger.error('Ошибка при удалении услуги:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

