"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
class ReviewController {
    static async getAll(req, res) {
        try {
            const reviews = await prisma_1.prisma.review.findMany({
                orderBy: { createdAt: 'desc' }
            });
            const formatted = reviews.map((r) => ({
                id: r.id,
                name: r.name,
                rating: r.rating,
                text: r.text,
                date: r.date,
                service: r.service || '',
                isPublished: r.isPublished
            }));
            return res.json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении отзывов:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async getById(req, res) {
        try {
            const { id } = req.params;
            const review = await prisma_1.prisma.review.findUnique({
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении отзыва:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async create(req, res) {
        try {
            const { name, rating, text, date, service, isPublished } = req.body;
            if (!name || !text || !date) {
                return res.status(400).json({ error: 'Имя, текст и дата обязательны' });
            }
            const review = await prisma_1.prisma.review.create({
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании отзыва:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async update(req, res) {
        try {
            const { id } = req.params;
            const { name, rating, text, date, service, isPublished } = req.body;
            const review = await prisma_1.prisma.review.update({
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении отзыва:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async delete(req, res) {
        try {
            const { id } = req.params;
            await prisma_1.prisma.review.delete({
                where: { id: parseInt(id) }
            });
            return res.json({ success: true });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении отзыва:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    // Получить только опубликованные отзывы для публичного сайта
    static async getPublished(req, res) {
        try {
            const reviews = await prisma_1.prisma.review.findMany({
                where: { isPublished: true },
                orderBy: { createdAt: 'desc' }
            });
            const formatted = reviews.map((r) => ({
                id: r.id,
                name: r.name,
                rating: r.rating,
                text: r.text,
                date: r.date,
                service: r.service || ''
            }));
            return res.json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении опубликованных отзывов:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.ReviewController = ReviewController;
//# sourceMappingURL=ReviewController.js.map