import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { NoteStatus } from '@prisma/client';
import { prisma } from '../utils/prisma';

const statusMap: { [key: string]: string } = {
    'PLANNED': 'Запланировано',
    'IN_PROGRESS': 'В работе',
    'COMPLETED': 'Выполнено'
};

const statusMapReverse: { [key: string]: string } = {
    'Запланировано': 'PLANNED',
    'В работе': 'IN_PROGRESS',
    'Выполнено': 'COMPLETED'
};

export class NoteController {
    static async getAll(req: Request, res: Response) {
        try {
            const notes = await prisma.note.findMany({
                orderBy: { createdAt: 'desc' }
            });

            const formatted = notes.map((n: any) => ({
                id: n.id,
                name: n.name || '',
                phone: n.phone,
                comment: n.comment || '',
                status: statusMap[n.status] || 'Запланировано',
                createdAt: n.createdAt.toISOString(),
                dueDate: n.dueDate?.toISOString().split('T')[0],
                dueTime: n.dueTime || '',
                completedAt: n.completedAt?.toISOString(),
                applicationId: n.applicationId || undefined
            }));

            return res.json({ success: true, data: formatted });
        } catch (error: any) {
            logger.error('Ошибка при получении заметок:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async getById(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const note = await prisma.note.findUnique({
                where: { id }
            });

            if (!note) {
                return res.status(404).json({ error: 'Заметка не найдена' });
            }

            return res.json({
                success: true,
                data: {
                    id: note.id,
                    name: note.name || '',
                    phone: note.phone,
                    comment: note.comment || '',
                    status: statusMap[note.status] || 'Запланировано',
                    createdAt: note.createdAt.toISOString(),
                    dueDate: note.dueDate?.toISOString().split('T')[0],
                    dueTime: note.dueTime || '',
                    completedAt: note.completedAt?.toISOString(),
                    applicationId: note.applicationId || undefined
                }
            });
        } catch (error: any) {
            logger.error('Ошибка при получении заметки:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async create(req: Request, res: Response) {
        try {
            const { name, phone, comment, status, dueDate, dueTime, applicationId } = req.body;

            if (!phone) {
                return res.status(400).json({ error: 'Телефон обязателен' });
            }

            const note = await prisma.note.create({
                data: {
                    name: name || null,
                    phone,
                    comment: comment || null,
                    status: (statusMapReverse[status] || 'PLANNED') as NoteStatus,
                    dueDate: dueDate ? new Date(dueDate) : null,
                    dueTime: dueTime || null,
                    applicationId: applicationId || null
                }
            });

            return res.status(201).json({ success: true, data: note });
        } catch (error: any) {
            logger.error('Ошибка при создании заметки:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async update(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const updateData = req.body;

            if (updateData.status) {
                updateData.status = (statusMapReverse[updateData.status] || 'PLANNED') as NoteStatus;
            }

            if (updateData.dueDate) {
                updateData.dueDate = new Date(updateData.dueDate);
            }

            if (updateData.status === 'COMPLETED' && !updateData.completedAt) {
                updateData.completedAt = new Date();
            }

            const note = await prisma.note.update({
                where: { id },
                data: updateData
            });

            return res.json({ success: true, data: note });
        } catch (error: any) {
            logger.error('Ошибка при обновлении заметки:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async delete(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            await prisma.note.delete({
                where: { id }
            });

            return res.json({ success: true });
        } catch (error: any) {
            logger.error('Ошибка при удалении заметки:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

