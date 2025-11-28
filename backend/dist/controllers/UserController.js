"use strict";
/**
 * UserController
 * REST API контроллеры для пользователей
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserController = void 0;
const Logger_1 = require("../utils/Logger");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const validation_1 = require("../utils/validation");
const ActivityLogService_1 = require("../services/ActivityLogService");
const prisma_1 = require("../utils/prisma");
class UserController {
    /**
     * GET /api/users
     * Получить всех пользователей
     */
    static async getAll(req, res) {
        try {
            const users = await prisma_1.prisma.user.findMany({
                orderBy: { createdAt: 'desc' }
            });
            // Убираем пароли из ответа и преобразуем роли в нижний регистр для фронтенда
            const safeUsers = users.map((user) => {
                const { password, ...safeUser } = user;
                // Преобразуем роль из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
                const role = safeUser.role?.toString().toLowerCase() || 'client';
                return {
                    ...safeUser,
                    role
                };
            });
            return res.json({ success: true, data: safeUsers });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении пользователей:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * GET /api/users/:id
     * Получить пользователя по ID
     */
    static async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const user = await prisma_1.prisma.user.findUnique({
                where: { id }
            });
            if (!user) {
                return res.status(404).json({ error: 'Пользователь не найден' });
            }
            const { password, ...safeUser } = user;
            // Преобразуем роль из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
            const role = safeUser.role?.toString().toLowerCase() || 'client';
            return res.json({
                success: true,
                data: {
                    ...safeUser,
                    role
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении пользователя:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * POST /api/users
     * Создать нового пользователя
     */
    static async create(req, res) {
        try {
            const userData = { ...req.body };
            // ВАЖНО: Если указан пароль, нужно его захешировать
            if (userData.password && userData.password.trim() !== '') {
                // Проверка сложности пароля
                try {
                    (0, validation_1.validatePassword)(userData.password, {
                        minLength: 8,
                        requireUppercase: true,
                        requireLowercase: true,
                        requireNumbers: true,
                        requireSpecialChars: false
                    });
                }
                catch (validationError) {
                    return res.status(400).json({
                        success: false,
                        error: validationError.message || 'Пароль не соответствует требованиям безопасности'
                    });
                }
                userData.password = await bcryptjs_1.default.hash(userData.password, 10);
            }
            else {
                return res.status(400).json({
                    success: false,
                    error: 'Пароль обязателен'
                });
            }
            // ВАЖНО: Убеждаемся, что роль в правильном формате (ADMIN, EMPLOYEE, CLIENT)
            if (userData.role) {
                const roleUpper = userData.role.toString().toUpperCase();
                if (['ADMIN', 'EMPLOYEE', 'CLIENT'].includes(roleUpper)) {
                    userData.role = roleUpper;
                }
                else {
                    // Если роль не распознана, устанавливаем CLIENT по умолчанию
                    Logger_1.logger.warn(`Неизвестная роль: ${userData.role}, устанавливаем CLIENT`);
                    userData.role = 'CLIENT';
                }
            }
            else {
                // Если роль не указана, устанавливаем CLIENT по умолчанию
                userData.role = 'CLIENT';
            }
            const user = await prisma_1.prisma.user.create({
                data: userData
            });
            // Логируем создание пользователя
            const userId = req.user?.id || null;
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            ActivityLogService_1.ActivityLogService.logCreate(userId, 'User', user.id, user.email, {
                name: { new: user.name },
                email: { new: user.email },
                role: { new: user.role }
            }, ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании создания пользователя:', err));
            const { password, ...safeUser } = user;
            // Преобразуем роль из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
            const role = safeUser.role?.toString().toLowerCase() || 'client';
            return res.status(201).json({
                success: true,
                data: {
                    ...safeUser,
                    role
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании пользователя:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * PUT /api/users/:id
     * Обновить пользователя
     */
    static async update(req, res) {
        try {
            const id = parseInt(req.params.id);
            // Получаем старые значения для логирования
            const oldUser = await prisma_1.prisma.user.findUnique({
                where: { id },
                select: { name: true, email: true, role: true, phone: true, position: true }
            });
            const updateData = { ...req.body };
            // ВАЖНО: Если обновляется пароль, нужно его захешировать
            if (updateData.password && updateData.password.trim() !== '') {
                // Проверка сложности пароля
                try {
                    (0, validation_1.validatePassword)(updateData.password, {
                        minLength: 8,
                        requireUppercase: true,
                        requireLowercase: true,
                        requireNumbers: true,
                        requireSpecialChars: false
                    });
                }
                catch (validationError) {
                    return res.status(400).json({
                        success: false,
                        error: validationError.message || 'Пароль не соответствует требованиям безопасности'
                    });
                }
                updateData.password = await bcryptjs_1.default.hash(updateData.password, 10);
            }
            else {
                // Если пароль не указан или пустой, не обновляем его
                delete updateData.password;
            }
            // ВАЖНО: Убеждаемся, что роль в правильном формате (ADMIN, EMPLOYEE, CLIENT)
            if (updateData.role) {
                const roleUpper = updateData.role.toString().toUpperCase();
                if (['ADMIN', 'EMPLOYEE', 'CLIENT'].includes(roleUpper)) {
                    updateData.role = roleUpper;
                }
                else {
                    // Если роль не распознана, оставляем текущую роль
                    Logger_1.logger.warn(`Неизвестная роль: ${updateData.role}, оставляем текущую роль`);
                    delete updateData.role;
                }
            }
            const user = await prisma_1.prisma.user.update({
                where: { id },
                data: updateData
            });
            // Логируем обновление пользователя
            const userId = req.user?.id || null;
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            if (oldUser) {
                const changes = {};
                if (updateData.name && oldUser.name !== updateData.name) {
                    changes.name = { old: oldUser.name, new: updateData.name };
                }
                if (updateData.email && oldUser.email !== updateData.email) {
                    changes.email = { old: oldUser.email, new: updateData.email };
                }
                if (updateData.role && oldUser.role !== updateData.role) {
                    changes.role = { old: oldUser.role, new: updateData.role };
                }
                if (updateData.phone !== undefined && oldUser.phone !== updateData.phone) {
                    changes.phone = { old: oldUser.phone, new: updateData.phone };
                }
                if (updateData.position !== undefined && oldUser.position !== updateData.position) {
                    changes.position = { old: oldUser.position, new: updateData.position };
                }
                if (Object.keys(changes).length > 0) {
                    ActivityLogService_1.ActivityLogService.logUpdate(userId, 'User', user.id, user.email, changes, ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании обновления пользователя:', err));
                }
            }
            const { password, ...safeUser } = user;
            // Преобразуем роль из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
            const role = safeUser.role?.toString().toLowerCase() || 'client';
            return res.json({
                success: true,
                data: {
                    ...safeUser,
                    role
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении пользователя:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * DELETE /api/users/:id
     * Удалить пользователя
     */
    static async delete(req, res) {
        try {
            const id = parseInt(req.params.id);
            // Получаем информацию о пользователе перед удалением для логирования
            const user = await prisma_1.prisma.user.findUnique({
                where: { id },
                select: { email: true }
            });
            await prisma_1.prisma.user.delete({
                where: { id }
            });
            // Логируем удаление пользователя
            const userId = req.user?.id || null;
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            if (user) {
                ActivityLogService_1.ActivityLogService.logDelete(userId, 'User', id, user.email, ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании удаления пользователя:', err));
            }
            return res.json({ success: true, message: 'Пользователь удален' });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении пользователя:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.UserController = UserController;
//# sourceMappingURL=UserController.js.map