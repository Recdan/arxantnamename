// ============================================
// AiMechanicService - Гибридный ИИ-Механик (Production)
// Комбинирует внутреннюю БД CRM и внешний LLM API
// ============================================

import { logger } from './Logger';
import type {
    ChatMessage,
    CostEstimate,
    AvailableSlot,
    AppointmentRequest,
    AiMechanicResponse,
    AiMechanicContext
} from '../types/ai-mechanic';
import { ScheduleService } from './ScheduleService';
import { GeminiAIService } from './GeminiAIService';

// Типы данных из основной системы
interface Service {
    id: number;
    name: string;
    price: number;
    category: string;
    code?: string;
}

interface InventoryItem {
    id: number;
    name: string;
    price: number;
    quantity: number;
    unit: string;
}

/**
 * Гибридный сервис ИИ-механика с реальной интеграцией LLM
 */
export class AiMechanicService {
    private static readonly COMPANY_NAME = 'АРХАНТ СЕРВИС';
    private static readonly COMPANY_LOCATION = 'г. Югорск';
    
    /**
     * Основной метод обработки сообщения (гибридный)
     */
    static async processMessage(
        userMessage: string,
        sessionId: number,
        services: Service[],
        inventory: InventoryItem[],
        context?: AiMechanicContext,
        chatHistory?: ChatMessage[]
    ): Promise<AiMechanicResponse> {
        // Шаг 1: Классификация запроса
        const requestType = this.classifyRequest(userMessage);
        
        if (requestType === 'crm_query') {
            // Обработка через внутреннюю БД CRM
            return this.handleCrmQuery(userMessage, services, inventory, context);
        } else {
            // Обработка через внешний LLM (Gemini)
            return this.handleGeneralQuestionWithLLM(userMessage, sessionId, context, chatHistory);
        }
    }

    /**
     * Классификация типа запроса
     */
    private static classifyRequest(message: string): 'crm_query' | 'general_question' {
        const crmKeywords = [
            'стоимость', 'цена', 'сколько стоит', 'ценник', 'расценки', 'прайс',
            'записаться', 'запись', 'прием', 'доступно', 'свободное время', 'свободен',
            'статус заказа', 'мой заказ', 'когда готов', 'готовность',
            'записаться на', 'запишите', 'можно записаться'
        ];
        
        const lowerMessage = message.toLowerCase();
        
        // Проверяем наличие CRM-ключевых слов
        const hasCrmKeyword = crmKeywords.some(kw => lowerMessage.includes(kw));
        
        // Проверяем вопросы общего характера (почему, как, что)
        const isGeneralQuestion = /^(почему|как|что|зачем|откуда|когда|где)/i.test(message.trim());
        
        return hasCrmKeyword ? 'crm_query' : 'general_question';
    }

    /**
     * Обработка CRM-запросов (локальная БД)
     */
    private static async handleCrmQuery(
        message: string,
        services: Service[],
        inventory: InventoryItem[],
        context?: AiMechanicContext
    ): Promise<AiMechanicResponse> {
        const lowerMessage = message.toLowerCase();
        
        // Расчет стоимости
        if (this.isCostQuery(lowerMessage)) {
            return this.handleCostEstimate(message, services, inventory);
        }
        
        // Запись на прием
        if (this.isAppointmentQuery(lowerMessage)) {
            return this.handleAppointmentRequest(message, context);
        }
        
        // Статус заказа
        if (this.isStatusQuery(lowerMessage)) {
            return {
                message: 'Для проверки статуса заказа укажите номер заказ-наряда или позвоните нам по телефону. 📞\n\n' +
                        '**Телефон:** 89223245555\n' +
                        '**Время работы:** Пн-Пт: 9:00-18:00, Сб: 10:00-16:00',
                type: 'text',
                suggestedActions: ['Позвонить', 'Узнать стоимость', 'Записаться на прием']
            };
        }
        
        // Если не распознали, перенаправляем на LLM
        return this.handleGeneralQuestionWithLLM(message, 0, context);
    }

    /**
     * Определение запроса стоимости
     */
    private static isCostQuery(message: string): boolean {
        return /стоимость|цена|сколько стоит|ценник|расценки|прайс/i.test(message);
    }

    /**
     * Определение запроса записи
     */
    private static isAppointmentQuery(message: string): boolean {
        return /записаться|запись|прием|доступно|свободное|свободен|запишите/i.test(message);
    }

    /**
     * Определение запроса статуса
     */
    private static isStatusQuery(message: string): boolean {
        return /статус|мой заказ|когда готов|готовность/i.test(message);
    }

    /**
     * Расчет стоимости (локальная БД)
     */
    private static handleCostEstimate(
        message: string,
        services: Service[],
        inventory: InventoryItem[]
    ): AiMechanicResponse {
        // Улучшенный парсинг услуги из сообщения
        let matchedService: Service | null = null;
        
        const servicePatterns: Record<string, RegExp> = {
            'Замена масла': /масло/i,
            'Замена фильтра': /фильтр/i,
            'Техническое обслуживание': /то\s|техническое обслуживание/i,
            'Диагностика': /диагностик/i,
            'Шиномонтаж': /шин/i,
            'Мойка': /моют|мойка/i,
            'Ремонт': /ремонт/i,
            'Развал-схождение': /развал|схожден/i,
            'Покраска': /крас|покрас/i
        };
        
        // Поиск услуги по паттернам
        for (const [serviceName, pattern] of Object.entries(servicePatterns)) {
            if (pattern.test(message)) {
                matchedService = services.find(s => 
                    s.name.toLowerCase().includes(serviceName.toLowerCase()) ||
                    serviceName.toLowerCase().includes(s.name.toLowerCase())
                ) || null;
                if (matchedService) break;
            }
        }
        
        // Если не нашли, берем первую подходящую услугу
        if (!matchedService && services.length > 0) {
            matchedService = services[0];
        }
        
        // Поиск запчастей для услуги
        const typicalParts: Array<{ name: string; price: number; quantity: number; unit: string }> = [];
        
        if (message.toLowerCase().includes('масло')) {
            const oil = inventory.find(i => i.name.toLowerCase().includes('масло'));
            const filter = inventory.find(i => i.name.toLowerCase().includes('фильтр'));
            if (oil) typicalParts.push({ name: oil.name, price: oil.price, quantity: 1, unit: oil.unit || 'шт.' });
            if (filter) typicalParts.push({ name: filter.name, price: filter.price, quantity: 1, unit: filter.unit || 'шт.' });
        }
        
        const totalParts = typicalParts.reduce((sum, part) => sum + (part.price * part.quantity), 0);
        const totalEstimate = (matchedService?.price || 0) + totalParts;
        
        const estimate: CostEstimate = {
            serviceName: matchedService?.name || 'Услуга',
            servicePrice: matchedService?.price || 0,
            parts: typicalParts,
            totalEstimate,
            currency: 'RUB',
            note: 'Ориентировочная стоимость. Точная цена определяется после диагностики автомобиля.'
        };
        
        const partsText = typicalParts.length > 0 
            ? `\n**Запчасти:**\n${typicalParts.map(p => `• ${p.name}: ${(p.price * p.quantity).toLocaleString('ru-RU')} ₽`).join('\n')}\n`
            : '';
        
        return {
            message: `💰 **Ориентировочная стоимость**\n\n` +
                    `**Услуга:** ${matchedService?.name || 'Стандартная услуга'}\n` +
                    `**Работы:** ${(matchedService?.price || 0).toLocaleString('ru-RU')} ₽${partsText}\n` +
                    `**Итого:** ${totalEstimate.toLocaleString('ru-RU')} ₽\n\n` +
                    `_${estimate.note}_\n\n` +
                    `💡 Хотите записаться? Просто напишите "записаться"!`,
            type: 'cost_estimate',
            data: estimate,
            suggestedActions: ['Записаться на прием', 'Узнать другую услугу', 'Позвонить']
        };
    }

    /**
     * Запись на прием (локальная БД)
     */
    private static async handleAppointmentRequest(
        message: string,
        context?: AiMechanicContext
    ): Promise<AiMechanicResponse> {
        // Парсинг даты из сообщения
        let preferredDate = '';
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const lowerMessage = message.toLowerCase();
        
        if (lowerMessage.includes('завтра') || lowerMessage.includes('tomorrow')) {
            preferredDate = tomorrow.toISOString().split('T')[0];
        } else if (lowerMessage.includes('сегодня') || lowerMessage.includes('today')) {
            preferredDate = today.toISOString().split('T')[0];
        } else {
            // По умолчанию завтра
            preferredDate = tomorrow.toISOString().split('T')[0];
        }
        
        // Получение доступных слотов
        let availableSlots: AvailableSlot[] = [];
        
        try {
            availableSlots = await ScheduleService.getAvailableSlots(preferredDate);
        } catch (error) {
            logger.error('Ошибка получения слотов:', error);
            // Генерируем слоты по умолчанию
            availableSlots = [
                { date: preferredDate, time: '09:00', available: true },
                { date: preferredDate, time: '11:00', available: true },
                { date: preferredDate, time: '14:00', available: true },
                { date: preferredDate, time: '16:00', available: true }
            ];
        }
        
        const dateFormatted = new Date(preferredDate).toLocaleDateString('ru-RU', { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'long' 
        });
        
        return {
            message: `📅 **Доступные слоты**\n\n` +
                    `**Дата:** ${dateFormatted}\n\n` +
                    availableSlots.slice(0, 6).map((slot, idx) => 
                        `${idx + 1}. 🕐 ${slot.time}`
                    ).join('\n') +
                    `\n\n💬 Напишите номер времени или "записаться на [время]", и я создам запись!`,
            type: 'appointment_slots',
            data: availableSlots,
            suggestedActions: availableSlots.slice(0, 4).map(slot => `Записаться на ${slot.time}`)
        };
    }

    /**
     * Обработка общих вопросов через LLM API (Gemini)
     */
    private static async handleGeneralQuestionWithLLM(
        message: string,
        sessionId: number,
        context?: AiMechanicContext,
        chatHistory?: ChatMessage[]
    ): Promise<AiMechanicResponse> {
        try {
            // Проверяем доступность сервиса
            if (!GeminiAIService.isAvailable()) {
                logger.warn('Gemini AI недоступен, используем fallback');
                // Fallback если Gemini недоступен
                return {
                    message: this.generateFallbackResponse(message),
                    type: 'text',
                    suggestedActions: ['Записаться на прием', 'Узнать стоимость']
                };
            }

            // Формируем историю для контекста
            const history: ChatMessage[] = chatHistory || [];
            
            logger.info('📤 Отправка в Gemini:', message.substring(0, 50) + '...');
            
            // Получаем ответ от Gemini
            const aiResponse = await GeminiAIService.getAiResponse(
                message,
                history,
                false // useThinkingMode = false для быстрых ответов
            );
            
            logger.info('📥 Получен ответ от Gemini');
            
            // Определяем предложенные действия на основе ответа
            const suggestedActions: string[] = [];
            
            if (aiResponse.toLowerCase().includes('запис') || aiResponse.toLowerCase().includes('диагност')) {
                suggestedActions.push('Записаться на прием');
            }
            if (aiResponse.toLowerCase().includes('стоимость') || aiResponse.toLowerCase().includes('цена')) {
                suggestedActions.push('Узнать точную стоимость');
            }
            
            // Добавляем стандартные действия если их нет
            if (suggestedActions.length === 0) {
                suggestedActions.push('Записаться на прием', 'Узнать стоимость', 'Задать другой вопрос');
            }
            
            return {
                message: aiResponse,
                type: 'text',
                suggestedActions
            };
        } catch (error) {
            logger.error('Ошибка обращения к Gemini API:', error);
            
            // Fallback ответ
            return this.generateFallbackResponse(message);
        }
    }

    /**
     * Вызов LLM API - теперь через GeminiAIService
     * Оставлено для обратной совместимости
     */
    private static async callLLMAPI(prompt: string, sessionId: number, history?: ChatMessage[]): Promise<string> {
        try {
            const { GeminiAIService } = await import('./GeminiAIService');
            
            if (!GeminiAIService.isAvailable()) {
                return this.generateFallbackResponse(prompt);
            }
            
            return await GeminiAIService.getAiResponse(prompt, history || [], false);
        } catch (error) {
            logger.warn('LLM API недоступен, используем заглушку:', error);
            return this.generateFallbackResponse(prompt);
        }
    }

    /**
     * Генерация fallback ответа (если LLM недоступен)
     */
    private static generateFallbackResponse(userQuestion: string): string {
        const lowerQuestion = userQuestion.toLowerCase();
        
        // Простые ответы на популярные вопросы
        if (lowerQuestion.includes('стучит') || lowerQuestion.includes('стук')) {
            return `🔧 **Проблема со стуком в двигателе** — это серьезный симптом, требующий диагностики.\n\n` +
                   `Возможные причины:\n` +
                   `• Износ подшипников\n` +
                   `• Проблемы с ГРМ\n` +
                   `• Неисправность водяного насоса\n` +
                   `• Детонация двигателя\n\n` +
                   `💡 **Рекомендация:** Приезжайте к нам на диагностику, чтобы точно определить причину. ` +
                   `Мы используем современное оборудование для точной диагностики.\n\n` +
                   `📞 Записаться: 89223245555`;
        }
        
        if (lowerQuestion.includes('масло') && (lowerQuestion.includes('когда') || lowerQuestion.includes('как часто'))) {
            return `🛢️ **Замена масла** — важная процедура для здоровья двигателя.\n\n` +
                   `**Рекомендуемая периодичность:**\n` +
                   `• Синтетическое масло: каждые 10,000-15,000 км\n` +
                   `• Полусинтетическое: каждые 7,000-10,000 км\n` +
                   `• Минеральное: каждые 5,000-7,000 км\n\n` +
                   `💡 Также учитывайте стиль вождения и условия эксплуатации.\n\n` +
                   `📅 Запишитесь к нам на замену масла: 89223245555`;
        }
        
        if (lowerQuestion.includes('синтетика') || lowerQuestion.includes('полусинтетика')) {
            return `🛢️ **Синтетика vs Полусинтетика**\n\n` +
                   `**Синтетическое масло:**\n` +
                   `✅ Лучше защита при экстремальных температурах\n` +
                   `✅ Дольше сохраняет свойства\n` +
                   `✅ Подходит для современных двигателей\n` +
                   `❌ Выше стоимость\n\n` +
                   `**Полусинтетическое:**\n` +
                   `✅ Хороший баланс цена/качество\n` +
                   `✅ Подходит для большинства автомобилей\n` +
                   `❌ Требует более частой замены\n\n` +
                   `💡 **Рекомендация:** Синтетика предпочтительнее для новых двигателей и суровых условий.\n\n` +
                   `📞 Позвоните нам для консультации: 89223245555`;
        }
        
        // Общий ответ
        return `Спасибо за ваш вопрос! 👋\n\n` +
               `Для получения детальной консультации рекомендую связаться с нашими специалистами:\n\n` +
               `📞 **Телефон:** 89223245555\n` +
               `🕐 **Время работы:** Пн-Пт: 9:00-18:00, Сб: 10:00-16:00\n\n` +
               `Мы готовы помочь с любыми вопросами по ремонту и обслуживанию вашего автомобиля!`;
    }

    /**
     * Создание записи (после подтверждения пользователем)
     */
    static async createAppointment(
        request: AppointmentRequest,
        context?: AiMechanicContext
    ): Promise<AiMechanicResponse> {
        try {
            const result = await ScheduleService.createAppointment({
                serviceId: request.serviceId || 0,
                serviceName: request.serviceName || 'Консультация',
                preferredDate: request.preferredDate,
                preferredTime: request.preferredTime,
                clientName: request.clientName || 'Клиент',
                clientPhone: request.clientPhone || '',
                vehicleId: request.vehicleId,
                vehicleInfo: request.vehicleInfo,
                status: 'pending_confirmation',
                source: 'ai_mechanic'
            });
            
            return {
                message: `✅ **Запись создана!**\n\n` +
                        `📋 **Детали:**\n` +
                        `• Услуга: ${request.serviceName || 'Консультация'}\n` +
                        `• Дата: ${new Date(request.preferredDate).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}\n` +
                        `• Время: ${request.preferredTime}\n\n` +
                        `📞 Наш менеджер свяжется с вами в ближайшее время для подтверждения записи.\n\n` +
                        `_Номер записи: #${result.id}_`,
                type: 'appointment_confirmed',
                data: { appointmentId: result.id },
                suggestedActions: []
            };
        } catch (error) {
            return {
                message: '❌ Произошла ошибка при создании записи.\n\n' +
                        'Пожалуйста, позвоните нам напрямую: 📞 **89223245555**',
                type: 'text',
                suggestedActions: []
            };
        }
    }
}
