import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';

export class ReviewController {
    static async getAll(req: Request, res: Response) {
        try {
            const reviews = await prisma.review.findMany({
                orderBy: { createdAt: 'desc' }
            });

            const formatted = reviews.map((r: any) => ({
                id: r.id,
                name: r.name,
                rating: r.rating,
                text: r.text,
                date: r.date,
                service: r.service || '',
                isPublished: r.isPublished
            }));

            return res.json({ success: true, data: formatted });
        } catch (error: any) {
            logger.error('Ошибка при получении отзывов:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async getById(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const review = await prisma.review.findUnique({
                where: { id: parseInt(id) }
            });

            if (!review) {
                return res.status(404).json({ error: 'Отзыв не найден' });
            }

            return res.json({
                success: true,
                data: {
                    id: review.id,
                    name: review.name,
                    rating: review.rating,
                    text: review.text,
                    date: review.date,
                    service: review.service || '',
                    isPublished: review.isPublished
                }
            });
        } catch (error: any) {
            logger.error('Ошибка при получении отзыва:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async create(req: Request, res: Response) {
        try {
            const { name, rating, text, date, service, isPublished } = req.body;

            if (!name || !text || !date) {
                return res.status(400).json({ error: 'Имя, текст и дата обязательны' });
            }

            const review = await prisma.review.create({
                data: {
                    name,
                    rating: rating || 5,
                    text,
                    date,
                    service: service || null,
                    isPublished: isPublished !== undefined ? isPublished : true
                }
            });

            return res.json({
                success: true,
                data: {
                    id: review.id,
                    name: review.name,
                    rating: review.rating,
                    text: review.text,
                    date: review.date,
                    service: review.service || '',
                    isPublished: review.isPublished
                }
            });
        } catch (error: any) {
            logger.error('Ошибка при создании отзыва:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { name, rating, text, date, service, isPublished } = req.body;

            const review = await prisma.review.update({
                where: { id: parseInt(id) },
                data: {
                    ...(name !== undefined && { name }),
                    ...(rating !== undefined && { rating }),
                    ...(text !== undefined && { text }),
                    ...(date !== undefined && { date }),
                    ...(service !== undefined && { service: service || null }),
                    ...(isPublished !== undefined && { isPublished })
                }
            });

            return res.json({
                success: true,
                data: {
                    id: review.id,
                    name: review.name,
                    rating: review.rating,
                    text: review.text,
                    date: review.date,
                    service: review.service || '',
                    isPublished: review.isPublished
                }
            });
        } catch (error: any) {
            logger.error('Ошибка при обновлении отзыва:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;

            await prisma.review.delete({
                where: { id: parseInt(id) }
            });

            return res.json({ success: true });
        } catch (error: any) {
            logger.error('Ошибка при удалении отзыва:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    // Получить только опубликованные отзывы для публичного сайта
    static async getPublished(req: Request, res: Response) {
        try {
            const reviews = await prisma.review.findMany({
                where: { isPublished: true },
                orderBy: { createdAt: 'desc' }
            });

            const formatted = reviews.map((r: any) => ({
                id: r.id,
                name: r.name,
                rating: r.rating,
                text: r.text,
                date: r.date,
                service: r.service || ''
            }));

            return res.json({ success: true, data: formatted });
        } catch (error: any) {
            logger.error('Ошибка при получении опубликованных отзывов:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

