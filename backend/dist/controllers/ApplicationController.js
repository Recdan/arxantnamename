"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
const statusMap = {
    'NEW': 'Новая',
    'PROCESSED': 'Обработана',
    'REJECTED': 'Отклонена',
    'COMPLETED': 'Выполнена'
};
const statusMapReverse = {
    'Новая': 'NEW',
    'Обработана': 'PROCESSED',
    'Отклонена': 'REJECTED',
    'Выполнена': 'COMPLETED'
};
class ApplicationController {
    static async getAll(req, res) {
        try {
            const applications = await prisma_1.prisma.application.findMany({
                include: {
                    notesList: true
                },
                orderBy: { createdAt: 'desc' }
            });
            const formatted = applications.map((a) => ({
                id: a.id,
                clientName: a.clientName,
                phone: a.phone,
                brand: a.brand || '',
                model: a.model || '',
                description: a.description,
                status: statusMap[a.status] || 'Новая',
                createdAt: a.createdAt.toISOString(),
                processedAt: a.processedAt?.toISOString(),
                notes: a.notes || ''
            }));
            return res.json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении заявок:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const application = await prisma_1.prisma.application.findUnique({
                where: { id },
                include: {
                    notesList: true
                }
            });
            if (!application) {
                return res.status(404).json({ error: 'Заявка не найдена' });
            }
            return res.json({
                success: true,
                data: {
                    id: application.id,
                    clientName: application.clientName,
                    phone: application.phone,
                    brand: application.brand || '',
                    model: application.model || '',
                    description: application.description,
                    status: statusMap[application.status] || 'Новая',
                    createdAt: application.createdAt.toISOString(),
                    processedAt: application.processedAt?.toISOString(),
                    notes: application.notes || ''
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении заявки:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async create(req, res) {
        try {
            const { clientName, phone, brand, model, description } = req.body;
            if (!clientName || !phone || !description) {
                return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
            }
            const application = await prisma_1.prisma.application.create({
                data: {
                    clientName,
                    phone,
                    brand: brand || null,
                    model: model || null,
                    description,
                    status: 'NEW'
                }
            });
            // Создаем уведомления для всех администраторов и менеджеров
            const adminsAndManagers = await prisma_1.prisma.user.findMany({
                where: {
                    role: {
                        in: ['ADMIN', 'EMPLOYEE']
                    },
                    isActive: true
                },
                select: {
                    id: true
                }
            });
            // Создаем уведомление для каждого администратора/менеджера
            if (adminsAndManagers.length > 0) {
                await prisma_1.prisma.notification.createMany({
                    data: adminsAndManagers.map((user) => ({
                        userId: user.id,
                        type: 'NEW_APPLICATION',
                        title: 'Новая заявка с сайта',
                        message: `Новая заявка от ${clientName} (${phone})${brand && model ? ` - ${brand} ${model}` : ''}`,
                        relatedId: application.id,
                        relatedType: 'application',
                        isRead: false
                    }))
                });
            }
            // Преобразуем данные для фронтенда (как в getAll)
            const formatted = {
                id: application.id,
                clientName: application.clientName,
                phone: application.phone,
                brand: application.brand || '',
                model: application.model || '',
                description: application.description,
                status: statusMap[application.status] || 'Новая',
                createdAt: application.createdAt.toISOString(),
                processedAt: application.processedAt?.toISOString(),
                notes: application.notes || ''
            };
            return res.status(201).json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании заявки:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async update(req, res) {
        try {
            const id = parseInt(req.params.id);
            const updateData = { ...req.body };
            // Удаляем поля, которые не должны обновляться напрямую
            const cleanUpdateData = {};
            // Обрабатываем статус (чтобы правильно установить processedAt)
            if (updateData.status) {
                const newStatus = (statusMapReverse[updateData.status] || 'NEW');
                cleanUpdateData.status = newStatus;
                // Получаем текущую заявку для проверки текущего статуса
                const currentApplication = await prisma_1.prisma.application.findUnique({
                    where: { id },
                    select: { status: true, processedAt: true }
                });
                // Устанавливаем processedAt если статус изменен на PROCESSED, COMPLETED или REJECTED
                // (только если статус действительно изменился)
                if (currentApplication && currentApplication.status !== newStatus) {
                    if ((newStatus === 'PROCESSED' || newStatus === 'COMPLETED' || newStatus === 'REJECTED')) {
                        // Используем переданное значение или устанавливаем текущую дату
                        if (updateData.processedAt) {
                            cleanUpdateData.processedAt = new Date(updateData.processedAt);
                        }
                        else {
                            cleanUpdateData.processedAt = new Date();
                        }
                    }
                    else if (newStatus === 'NEW') {
                        // Если статус возвращается в NEW, сбрасываем processedAt
                        cleanUpdateData.processedAt = null;
                    }
                }
                else if (!currentApplication) {
                    // Если заявка не найдена, это ошибка, но обработаем gracefully
                    return res.status(404).json({ error: 'Заявка не найдена' });
                }
            }
            else if (updateData.processedAt !== undefined) {
                // Если processedAt передается отдельно (без изменения статуса)
                cleanUpdateData.processedAt = updateData.processedAt ? new Date(updateData.processedAt) : null;
            }
            // Добавляем notes если передано
            if (updateData.notes !== undefined) {
                cleanUpdateData.notes = updateData.notes;
            }
            // Если нет полей для обновления, возвращаем ошибку
            if (Object.keys(cleanUpdateData).length === 0) {
                return res.status(400).json({ error: 'Нет полей для обновления' });
            }
            const application = await prisma_1.prisma.application.update({
                where: { id },
                data: cleanUpdateData,
                include: {
                    notesList: true
                }
            });
            // Преобразуем данные для фронтенда (как в getAll)
            const formatted = {
                id: application.id,
                clientName: application.clientName,
                phone: application.phone,
                brand: application.brand || '',
                model: application.model || '',
                description: application.description,
                status: statusMap[application.status] || 'Новая',
                createdAt: application.createdAt.toISOString(),
                processedAt: application.processedAt?.toISOString(),
                notes: application.notes || ''
            };
            return res.json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении заявки:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async delete(req, res) {
        try {
            const id = parseInt(req.params.id);
            await prisma_1.prisma.application.delete({
                where: { id }
            });
            return res.json({ success: true });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении заявки:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.ApplicationController = ApplicationController;
//# sourceMappingURL=ApplicationController.js.map