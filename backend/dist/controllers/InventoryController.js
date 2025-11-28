"use strict";
/**
 * InventoryController
 * REST API контроллеры для склада
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryController = void 0;
const Logger_1 = require("../utils/Logger");
const ActivityLogService_1 = require("../services/ActivityLogService");
const prisma_1 = require("../utils/prisma");
class InventoryController {
    /**
     * GET /api/inventory
     * Получить все товары на складе
     */
    static async getAll(req, res) {
        try {
            const items = await prisma_1.prisma.inventoryItem.findMany({
                include: {
                    supplier: {
                        select: { id: true, companyName: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            });
            return res.json({ success: true, data: items });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении товаров:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * GET /api/inventory/:id
     * Получить товар по ID
     */
    static async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const item = await prisma_1.prisma.inventoryItem.findUnique({
                where: { id },
                include: {
                    supplier: {
                        select: { id: true, companyName: true }
                    }
                }
            });
            if (!item) {
                return res.status(404).json({ error: 'Товар не найден' });
            }
            return res.json({ success: true, data: item });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении товара:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * POST /api/inventory
     * Создать новый товар
     */
    static async create(req, res) {
        try {
            const itemData = req.body;
            const item = await prisma_1.prisma.inventoryItem.create({
                data: itemData,
                include: {
                    supplier: {
                        select: { id: true, companyName: true }
                    }
                }
            });
            // Логируем создание товара
            const userId = req.user?.id || null;
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            ActivityLogService_1.ActivityLogService.logCreate(userId, 'InventoryItem', item.id, item.name, {
                name: { new: item.name },
                sku: { new: item.sku },
                quantity: { new: Number(item.quantity) },
                sellingPrice: { new: Number(item.sellingPrice) }
            }, ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании создания товара:', err));
            return res.status(201).json({ success: true, data: item });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании товара:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * PUT /api/inventory/:id
     * Обновить товар
     */
    static async update(req, res) {
        try {
            const id = parseInt(req.params.id);
            // Получаем старые значения для логирования
            const oldItem = await prisma_1.prisma.inventoryItem.findUnique({
                where: { id },
                select: { name: true, sku: true, quantity: true, sellingPrice: true, costPrice: true }
            });
            const updateData = req.body;
            const item = await prisma_1.prisma.inventoryItem.update({
                where: { id },
                data: updateData,
                include: {
                    supplier: {
                        select: { id: true, companyName: true }
                    }
                }
            });
            // Логируем обновление товара
            const userId = req.user?.id || null;
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            if (oldItem) {
                const changes = {};
                if (updateData.name && oldItem.name !== updateData.name) {
                    changes.name = { old: oldItem.name, new: updateData.name };
                }
                if (updateData.sku && oldItem.sku !== updateData.sku) {
                    changes.sku = { old: oldItem.sku, new: updateData.sku };
                }
                if (updateData.quantity !== undefined && Number(oldItem.quantity) !== Number(updateData.quantity)) {
                    changes.quantity = { old: Number(oldItem.quantity), new: Number(updateData.quantity) };
                }
                if (updateData.sellingPrice !== undefined && Number(oldItem.sellingPrice) !== Number(updateData.sellingPrice)) {
                    changes.sellingPrice = { old: Number(oldItem.sellingPrice), new: Number(updateData.sellingPrice) };
                }
                if (updateData.costPrice !== undefined && Number(oldItem.costPrice || 0) !== Number(updateData.costPrice || 0)) {
                    changes.costPrice = { old: Number(oldItem.costPrice || 0), new: Number(updateData.costPrice || 0) };
                }
                if (Object.keys(changes).length > 0) {
                    ActivityLogService_1.ActivityLogService.logUpdate(userId, 'InventoryItem', item.id, item.name, changes, ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании обновления товара:', err));
                }
            }
            return res.json({ success: true, data: item });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении товара:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * DELETE /api/inventory/:id
     * Удалить товар
     */
    static async delete(req, res) {
        try {
            const id = parseInt(req.params.id);
            // Получаем информацию о товаре перед удалением для логирования
            const item = await prisma_1.prisma.inventoryItem.findUnique({
                where: { id },
                select: { name: true, sku: true }
            });
            await prisma_1.prisma.inventoryItem.delete({
                where: { id }
            });
            // Логируем удаление товара
            const userId = req.user?.id || null;
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            if (item) {
                ActivityLogService_1.ActivityLogService.logDelete(userId, 'InventoryItem', id, item.name, ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании удаления товара:', err));
            }
            return res.json({ success: true, message: 'Товар удален' });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении товара:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.InventoryController = InventoryController;
//# sourceMappingURL=InventoryController.js.map