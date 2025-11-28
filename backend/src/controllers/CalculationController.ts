import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';

export class CalculationController {
    static async getAll(req: Request, res: Response) {
        try {
            const calculations = await prisma.calculation.findMany({
                include: {
                    services: true,
                    parts: true
                },
                orderBy: { createdAt: 'desc' }
            });

            const formatted = calculations.map((c: any) => ({
                id: c.id,
                clientName: c.clientName,
                phone: c.phone || '',
                vehicleInfo: c.vehicleInfo || '',
                totalPrice: Number(c.totalPrice),
                notes: c.notes || '',
                createdAt: c.createdAt.toISOString(),
                services: c.services.map((s: any) => ({
                    id: s.id,
                    name: s.name,
                    code: s.code || '',
                    description: s.description || '',
                    quantity: Number(s.quantity),
                    coefficient: Number(s.coefficient),
                    price: Number(s.price),
                    pricingType: s.pricingType || 'fixed',
                    standardHours: s.standardHours ? Number(s.standardHours) : undefined,
                    discount: Number(s.discount)
                })),
                parts: c.parts.map((p: any) => ({
                    id: p.id,
                    name: p.name,
                    quantity: Number(p.quantity),
                    price: Number(p.price),
                    discount: Number(p.discount),
                    unit: p.unit
                }))
            }));

            return res.json({ success: true, data: formatted });
        } catch (error: any) {
            logger.error('Ошибка при получении калькуляций:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async getById(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const calculation = await prisma.calculation.findUnique({
                where: { id },
                include: {
                    services: true,
                    parts: true
                }
            });

            if (!calculation) {
                return res.status(404).json({ error: 'Калькуляция не найдена' });
            }

            return res.json({
                success: true,
                data: {
                    id: calculation.id,
                    clientName: calculation.clientName,
                    phone: calculation.phone || '',
                    vehicleInfo: calculation.vehicleInfo || '',
                    totalPrice: Number(calculation.totalPrice),
                    notes: calculation.notes || '',
                    createdAt: calculation.createdAt.toISOString(),
                    services: calculation.services.map((s: any) => ({
                        id: s.id,
                        name: s.name,
                        code: s.code || '',
                        description: s.description || '',
                        quantity: Number(s.quantity),
                        coefficient: Number(s.coefficient),
                        price: Number(s.price),
                        pricingType: s.pricingType || 'fixed',
                        standardHours: s.standardHours ? Number(s.standardHours) : undefined,
                        discount: Number(s.discount)
                    })),
                    parts: calculation.parts.map((p: any) => ({
                        id: p.id,
                        name: p.name,
                        quantity: Number(p.quantity),
                        price: Number(p.price),
                        discount: Number(p.discount),
                        unit: p.unit
                    }))
                }
            });
        } catch (error: any) {
            logger.error('Ошибка при получении калькуляции:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async create(req: Request, res: Response) {
        try {
            const { clientName, phone, vehicleInfo, totalPrice, notes, services, parts } = req.body;

            if (!clientName) {
                return res.status(400).json({ error: 'Имя клиента обязательно' });
            }

            const calculation = await prisma.calculation.create({
                data: {
                    clientName,
                    phone: phone || null,
                    vehicleInfo: vehicleInfo || null,
                    totalPrice: totalPrice || 0,
                    notes: notes || null,
                    services: services ? {
                        create: services.map((s: any) => ({
                            name: s.name,
                            code: s.code || null,
                            description: s.description || null,
                            quantity: s.quantity || 1,
                            coefficient: s.coefficient || 1,
                            price: s.price || 0,
                            pricingType: s.pricingType || 'fixed',
                            standardHours: s.standardHours || null,
                            discount: s.discount || 0
                        }))
                    } : undefined,
                    parts: parts ? {
                        create: parts.map((p: any) => ({
                            name: p.name,
                            quantity: p.quantity || 1,
                            price: p.price || 0,
                            discount: p.discount || 0,
                            unit: p.unit || 'шт.'
                        }))
                    } : undefined
                },
                include: {
                    services: true,
                    parts: true
                }
            });

            return res.status(201).json({ success: true, data: calculation });
        } catch (error: any) {
            logger.error('Ошибка при создании калькуляции:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async update(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const updateData = req.body;

            // Удаляем старые услуги и запчасти, если переданы новые
            if (updateData.services !== undefined || updateData.parts !== undefined) {
                await prisma.calculationService.deleteMany({
                    where: { calculationId: id }
                });
                await prisma.calculationPart.deleteMany({
                    where: { calculationId: id }
                });
            }

            const calculation = await prisma.calculation.update({
                where: { id },
                data: {
                    clientName: updateData.clientName,
                    phone: updateData.phone || null,
                    vehicleInfo: updateData.vehicleInfo || null,
                    totalPrice: updateData.totalPrice || 0,
                    notes: updateData.notes || null,
                    services: updateData.services ? {
                        create: updateData.services.map((s: any) => ({
                            name: s.name,
                            code: s.code || null,
                            description: s.description || null,
                            quantity: s.quantity || 1,
                            coefficient: s.coefficient || 1,
                            price: s.price || 0,
                            pricingType: s.pricingType || 'fixed',
                            standardHours: s.standardHours || null,
                            discount: s.discount || 0
                        }))
                    } : undefined,
                    parts: updateData.parts ? {
                        create: updateData.parts.map((p: any) => ({
                            name: p.name,
                            quantity: p.quantity || 1,
                            price: p.price || 0,
                            discount: p.discount || 0,
                            unit: p.unit || 'шт.'
                        }))
                    } : undefined
                },
                include: {
                    services: true,
                    parts: true
                }
            });

            return res.json({ success: true, data: calculation });
        } catch (error: any) {
            logger.error('Ошибка при обновлении калькуляции:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async delete(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            await prisma.calculation.delete({
                where: { id }
            });

            return res.json({ success: true });
        } catch (error: any) {
            logger.error('Ошибка при удалении калькуляции:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

