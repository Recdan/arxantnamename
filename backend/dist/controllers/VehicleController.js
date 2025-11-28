"use strict";
/**
 * VehicleController
 * REST API контроллеры для транспортных средств
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.VehicleController = void 0;
const Logger_1 = require("../utils/Logger");
const ActivityLogService_1 = require("../services/ActivityLogService");
const prisma_1 = require("../utils/prisma");
class VehicleController {
    /**
     * GET /api/vehicles
     * Получить все транспортные средства
     */
    static async getAll(req, res) {
        try {
            const vehicles = await prisma_1.prisma.vehicle.findMany({
                include: {
                    owner: {
                        select: { id: true, name: true, email: true, phone: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            });
            return res.json({ success: true, data: vehicles });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении транспортных средств:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * GET /api/vehicles/:id
     * Получить транспортное средство по ID
     */
    static async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const vehicle = await prisma_1.prisma.vehicle.findUnique({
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении транспортного средства:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * POST /api/vehicles
     * Создать новое транспортное средство
     */
    static async create(req, res) {
        try {
            const vehicleData = req.body;
            const vehicle = await prisma_1.prisma.vehicle.create({
                data: vehicleData,
                include: {
                    owner: {
                        select: { id: true, name: true, email: true, phone: true }
                    }
                }
            });
            // Логируем создание транспортного средства
            const userId = req.user?.id || null;
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            ActivityLogService_1.ActivityLogService.logCreate(userId, 'Vehicle', vehicle.id, `${vehicle.brand} ${vehicle.model}`, {
                brand: { new: vehicle.brand },
                model: { new: vehicle.model },
                plate: { new: vehicle.plate || null }
            }, ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании создания ТС:', err));
            return res.status(201).json({ success: true, data: vehicle });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании транспортного средства:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * PUT /api/vehicles/:id
     * Обновить транспортное средство
     */
    static async update(req, res) {
        try {
            const id = parseInt(req.params.id);
            // Получаем старые значения для логирования
            const oldVehicle = await prisma_1.prisma.vehicle.findUnique({
                where: { id },
                select: { brand: true, model: true, plate: true, year: true }
            });
            const updateData = req.body;
            const vehicle = await prisma_1.prisma.vehicle.update({
                where: { id },
                data: updateData,
                include: {
                    owner: {
                        select: { id: true, name: true, email: true, phone: true }
                    }
                }
            });
            // Логируем обновление транспортного средства
            const userId = req.user?.id || null;
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            if (oldVehicle) {
                const changes = {};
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
                    ActivityLogService_1.ActivityLogService.logUpdate(userId, 'Vehicle', vehicle.id, `${vehicle.brand} ${vehicle.model}`, changes, ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании обновления ТС:', err));
                }
            }
            return res.json({ success: true, data: vehicle });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении транспортного средства:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * DELETE /api/vehicles/:id
     * Удалить транспортное средство
     */
    static async delete(req, res) {
        try {
            const id = parseInt(req.params.id);
            // Получаем информацию о ТС перед удалением для логирования
            const vehicle = await prisma_1.prisma.vehicle.findUnique({
                where: { id },
                select: { brand: true, model: true }
            });
            await prisma_1.prisma.vehicle.delete({
                where: { id }
            });
            // Логируем удаление транспортного средства
            const userId = req.user?.id || null;
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            if (vehicle) {
                ActivityLogService_1.ActivityLogService.logDelete(userId, 'Vehicle', id, `${vehicle.brand} ${vehicle.model}`, ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании удаления ТС:', err));
            }
            return res.json({ success: true, message: 'Транспортное средство удалено' });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении транспортного средства:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.VehicleController = VehicleController;
//# sourceMappingURL=VehicleController.js.map