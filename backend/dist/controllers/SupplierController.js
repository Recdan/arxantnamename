"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SupplierController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
class SupplierController {
    static async getAll(req, res) {
        try {
            const suppliers = await prisma_1.prisma.supplier.findMany({
                orderBy: { createdAt: 'desc' }
            });
            const formatted = suppliers.map((s) => ({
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении поставщиков:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const supplier = await prisma_1.prisma.supplier.findUnique({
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении поставщика:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async create(req, res) {
        try {
            const { companyName, contactPerson, phone, email, apiEndpointUrl, apiKey, apiSecret, autoSyncEnabled } = req.body;
            if (!companyName) {
                return res.status(400).json({ error: 'Название компании обязательно' });
            }
            const supplier = await prisma_1.prisma.supplier.create({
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании поставщика:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async update(req, res) {
        try {
            const id = parseInt(req.params.id);
            const updateData = req.body;
            const supplier = await prisma_1.prisma.supplier.update({
                where: { id },
                data: updateData
            });
            return res.json({ success: true, data: supplier });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении поставщика:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async delete(req, res) {
        try {
            const id = parseInt(req.params.id);
            await prisma_1.prisma.supplier.delete({
                where: { id }
            });
            return res.json({ success: true });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении поставщика:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.SupplierController = SupplierController;
//# sourceMappingURL=SupplierController.js.map