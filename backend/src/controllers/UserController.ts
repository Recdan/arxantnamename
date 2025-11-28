/**
 * UserController
 * REST API контроллеры для пользователей
 */

import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import bcrypt from 'bcryptjs';
import { validatePassword, ValidationError } from '../utils/validation';
import { ActivityLogService } from '../services/ActivityLogService';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../utils/prisma';

export class UserController {
    /**
     * GET /api/users
     * Получить всех пользователей
     */
    static async getAll(req: Request, res: Response) {
        try {
            const users = await prisma.user.findMany({
                orderBy: { createdAt: 'desc' }
            });

            // Убираем пароли из ответа и преобразуем роли в нижний регистр для фронтенда
            const safeUsers = users.map((user: any) => {
                const { password, ...safeUser } = user;
                // Преобразуем роль из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
                const role = safeUser.role?.toString().toLowerCase() || 'client';
                return {
                    ...safeUser,
                    role
                };
            });

            return res.json({ success: true, data: safeUsers });
        } catch (error: any) {
            logger.error('Ошибка при получении пользователей:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/users/:id
     * Получить пользователя по ID
     */
    static async getById(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const user = await prisma.user.findUnique({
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
        } catch (error: any) {
            logger.error('Ошибка при получении пользователя:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /api/users
     * Создать нового пользователя
     */
    static async create(req: Request, res: Response) {
        try {
            const userData = { ...req.body };

            // ВАЖНО: Если указан пароль, нужно его захешировать
            if (userData.password && userData.password.trim() !== '') {
                // Проверка сложности пароля
                try {
                    validatePassword(userData.password, {
                        minLength: 8,
                        requireUppercase: true,
                        requireLowercase: true,
                        requireNumbers: true,
                        requireSpecialChars: false
                    });
                } catch (validationError: any) {
                    return res.status(400).json({ 
                        success: false,
                        error: validationError.message || 'Пароль не соответствует требованиям безопасности'
                    });
                }
                userData.password = await bcrypt.hash(userData.password, 10);
            } else {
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
                } else {
                    // Если роль не распознана, устанавливаем CLIENT по умолчанию
                    logger.warn(`Неизвестная роль: ${userData.role}, устанавливаем CLIENT`);
                    userData.role = 'CLIENT';
                }
            } else {
                // Если роль не указана, устанавливаем CLIENT по умолчанию
                userData.role = 'CLIENT';
            }

            const user = await prisma.user.create({
                data: userData
            });

            // Логируем создание пользователя
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            ActivityLogService.logCreate(
                userId,
                'User',
                user.id,
                user.email,
                {
                    name: { new: user.name },
                    email: { new: user.email },
                    role: { new: user.role }
                },
                ipAddress,
                userAgent
            ).catch(err => logger.error('Ошибка при логировании создания пользователя:', err));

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
        } catch (error: any) {
            logger.error('Ошибка при создании пользователя:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * PUT /api/users/:id
     * Обновить пользователя
     */
    static async update(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            
            // Получаем старые значения для логирования
            const oldUser = await prisma.user.findUnique({
                where: { id },
                select: { name: true, email: true, role: true, phone: true, position: true }
            });
            
            const updateData = { ...req.body };

            // ВАЖНО: Если обновляется пароль, нужно его захешировать
            if (updateData.password && updateData.password.trim() !== '') {
                // Проверка сложности пароля
                try {
                    validatePassword(updateData.password, {
                        minLength: 8,
                        requireUppercase: true,
                        requireLowercase: true,
                        requireNumbers: true,
                        requireSpecialChars: false
                    });
                } catch (validationError: any) {
                    return res.status(400).json({ 
                        success: false,
                        error: validationError.message || 'Пароль не соответствует требованиям безопасности'
                    });
                }
                updateData.password = await bcrypt.hash(updateData.password, 10);
            } else {
                // Если пароль не указан или пустой, не обновляем его
                delete updateData.password;
            }

            // ВАЖНО: Убеждаемся, что роль в правильном формате (ADMIN, EMPLOYEE, CLIENT)
            if (updateData.role) {
                const roleUpper = updateData.role.toString().toUpperCase();
                if (['ADMIN', 'EMPLOYEE', 'CLIENT'].includes(roleUpper)) {
                    updateData.role = roleUpper;
                } else {
                    // Если роль не распознана, оставляем текущую роль
                    logger.warn(`Неизвестная роль: ${updateData.role}, оставляем текущую роль`);
                    delete updateData.role;
                }
            }

            const user = await prisma.user.update({
                where: { id },
                data: updateData
            });

            // Логируем обновление пользователя
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            
            if (oldUser) {
                const changes: Record<string, { old?: any; new?: any }> = {};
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
                    ActivityLogService.logUpdate(
                        userId,
                        'User',
                        user.id,
                        user.email,
                        changes,
                        ipAddress,
                        userAgent
                    ).catch(err => logger.error('Ошибка при логировании обновления пользователя:', err));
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
        } catch (error: any) {
            logger.error('Ошибка при обновлении пользователя:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * DELETE /api/users/:id
     * Удалить пользователя
     */
    static async delete(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            
            // Получаем информацию о пользователе перед удалением для логирования
            const user = await prisma.user.findUnique({
                where: { id },
                select: { email: true }
            });
            
            await prisma.user.delete({
                where: { id }
            });

            // Логируем удаление пользователя
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            if (user) {
                ActivityLogService.logDelete(
                    userId,
                    'User',
                    id,
                    user.email,
                    ipAddress,
                    userAgent
                ).catch(err => logger.error('Ошибка при логировании удаления пользователя:', err));
            }

            return res.json({ success: true, message: 'Пользователь удален' });
        } catch (error: any) {
            logger.error('Ошибка при удалении пользователя:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

