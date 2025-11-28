import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';

export class SupplierController {
    static async getAll(req: Request, res: Response) {
        try {
            const suppliers = await prisma.supplier.findMany({
                orderBy: { createdAt: 'desc' }
            });

            const formatted = suppliers.map((s: any) => ({
                id: s.id,
                companyName: s.companyName,
                contactPerson: s.contactPerson || '',
                phone: s.phone || '',
                email: s.email || '',
                apiEndpointUrl: s.apiEndpointUrl || '',
                apiKey: s.apiKey || '',
                apiSecret: s.apiSecret || '',
                autoSyncEnabled: s.autoSyncEnabled,
                lastSyncAt: s.lastSyncAt?.toISOString()
            }));

            return res.json({ success: true, data: formatted });
        } catch (error: any) {
            logger.error('Ошибка при получении поставщиков:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async getById(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const supplier = await prisma.supplier.findUnique({
                where: { id }
            });

            if (!supplier) {
                return res.status(404).json({ error: 'Поставщик не найден' });
            }

            return res.json({
                success: true,
                data: {
                    id: supplier.id,
                    companyName: supplier.companyName,
                    contactPerson: supplier.contactPerson || '',
                    phone: supplier.phone || '',
                    email: supplier.email || '',
                    apiEndpointUrl: supplier.apiEndpointUrl || '',
                    apiKey: supplier.apiKey || '',
                    apiSecret: supplier.apiSecret || '',
                    autoSyncEnabled: supplier.autoSyncEnabled,
                    lastSyncAt: supplier.lastSyncAt?.toISOString()
                }
            });
        } catch (error: any) {
            logger.error('Ошибка при получении поставщика:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async create(req: Request, res: Response) {
        try {
            const {
                companyName,
                contactPerson,
                phone,
                email,
                apiEndpointUrl,
                apiKey,
                apiSecret,
                autoSyncEnabled
            } = req.body;

            if (!companyName) {
                return res.status(400).json({ error: 'Название компании обязательно' });
            }

            const supplier = await prisma.supplier.create({
                data: {
                    companyName,
                    contactPerson: contactPerson || null,
                    phone: phone || null,
                    email: email || null,
                    apiEndpointUrl: apiEndpointUrl || null,
                    apiKey: apiKey || null,
                    apiSecret: apiSecret || null,
                    autoSyncEnabled: autoSyncEnabled || false
                }
            });

            return res.status(201).json({ success: true, data: supplier });
        } catch (error: any) {
            logger.error('Ошибка при создании поставщика:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async update(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const updateData = req.body;

            const supplier = await prisma.supplier.update({
                where: { id },
                data: updateData
            });

            return res.json({ success: true, data: supplier });
        } catch (error: any) {
            logger.error('Ошибка при обновлении поставщика:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async delete(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            await prisma.supplier.delete({
                where: { id }
            });

            return res.json({ success: true });
        } catch (error: any) {
            logger.error('Ошибка при удалении поставщика:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

