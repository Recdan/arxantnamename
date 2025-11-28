// ============================================
// AiMechanicServiceEnhanced - Гибридный ИИ-Механик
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

interface WorkOrder {
    id: number;
    status: string;
    scheduledDate?: string;
    scheduledTime?: string;
}

/**
 * Расширенный сервис ИИ-механика с интеграцией LLM
 */
export class AiMechanicServiceEnhanced {
    private static storageKey = 'ai_mechanic_context';
    private static llmApiKey: string | null = null;
    private static llmProvider: 'gemini' | 'openai' | 'anthropic' = 'gemini';
    
    /**
     * Инициализация LLM (читается из env, но в браузере через бэкенд-прокси)
     */
    static initializeLLM(apiKey?: string, provider?: string): void {
        // В реальной системе ключи читаются из .env на бэкенде
        // Здесь только структура для фронтенда
        this.llmProvider = (provider as any) || 'gemini';
    }

    /**
     * Определение типа запроса
     */
    private static classifyRequest(message: string): 'crm_query' | 'general_question' {
        const crmKeywords = [
            'стоимость', 'цена', 'сколько стоит', 'ценник', 'расценки',
            'записаться', 'запись', 'прием', 'доступно', 'свободное время',
            'статус заказа', 'мой заказ', 'когда готов'
        ];
        
        const lowerMessage = message.toLowerCase();
        return crmKeywords.some(kw => lowerMessage.includes(kw))
            ? 'crm_query'
            : 'general_question';
    }

    /**
     * Основной метод обработки (гибридный)
     */
    static async processMessage(
        userMessage: string,
        sessionId: number,
        services: Service[],
        inventory: InventoryItem[],
        scheduleService?: {
            getAvailableSlots: (date: string) => Promise<AvailableSlot[]>;
            createAppointment: (data: any) => Promise<{ id: number }>;
        }
    ): Promise<AiMechanicResponse> {
        const requestType = this.classifyRequest(userMessage);
        
        if (requestType === 'crm_query') {
            // Обработка через внутреннюю БД CRM
            return this.handleCrmQuery(userMessage, services, inventory, scheduleService);
        } else {
            // Обработка через внешний LLM
            return this.handleGeneralQuestionWithLLM(userMessage, sessionId);
        }
    }

    /**
     * Обработка CRM-запросов (локальная БД)
     */
    private static async handleCrmQuery(
        message: string,
        services: Service[],
        inventory: InventoryItem[],
        scheduleService?: {
            getAvailableSlots: (date: string) => Promise<AvailableSlot[]>;
            createAppointment: (data: any) => Promise<{ id: number }>;
        }
    ): Promise<AiMechanicResponse> {
        const lowerMessage = message.toLowerCase();
        
        // Расчет стоимости
        if (lowerMessage.includes('стоимость') || lowerMessage.includes('цена') || lowerMessage.includes('сколько стоит')) {
            return this.handleCostEstimate(message, services, inventory);
        }
        
        // Запись на прием
        if (lowerMessage.includes('записаться') || lowerMessage.includes('запись') || lowerMessage.includes('прием')) {
            return this.handleAppointmentRequest(message, scheduleService);
        }
        
        // Статус заказа
        if (lowerMessage.includes('статус') || lowerMessage.includes('мой заказ')) {
            return {
                message: 'Для проверки статуса заказа укажите номер заказ-наряда или позвоните нам: 89223245555',
                type: 'text',
                suggestedActions: ['Позвонить', 'Написать номер заказа']
            };
        }
        
        // Fallback на общий вопрос
        return this.handleGeneralQuestionWithLLM(message, 0);
    }

    /**
     * Расчет стоимости (локальная БД)
     */
    private static handleCostEstimate(
        message: string,
        services: Service[],
        inventory: InventoryItem[]
    ): AiMechanicResponse {
        // Простой парсинг и поиск в БД
        let serviceName = '';
        
        const serviceKeywords: Record<string, string> = {
            'масло': 'Замена масла',
            'фильтр': 'Замена фильтра',
            'то': 'Техническое обслуживание',
            'диагностика': 'Диагностика',
            'шиномонтаж': 'Шиномонтаж',
            'мойка': 'Мойка',
            'ремонт': 'Ремонт'
        };
        
        for (const [keyword, service] of Object.entries(serviceKeywords)) {
            if (message.toLowerCase().includes(keyword)) {
                serviceName = service;
                break;
            }
        }
        
        const foundService = services.find(s => 
            s.name.toLowerCase().includes(serviceName.toLowerCase()) ||
            serviceName.toLowerCase().includes(s.name.toLowerCase())
        ) || services[0];
        
        const typicalParts: Array<{ name: string; price: number; quantity: number }> = [];
        
        if (serviceName.includes('масло')) {
            const oil = inventory.find(i => i.name.toLowerCase().includes('масло'));
            const filter = inventory.find(i => i.name.toLowerCase().includes('фильтр'));
            if (oil) typicalParts.push({ name: oil.name, price: oil.price, quantity: 1 });
            if (filter) typicalParts.push({ name: filter.name, price: filter.price, quantity: 1 });
        }
        
        const totalParts = typicalParts.reduce((sum, part) => sum + (part.price * part.quantity), 0);
        const totalEstimate = (foundService?.price || 0) + totalParts;
        
        const estimate: CostEstimate = {
            serviceName: foundService?.name || serviceName,
            servicePrice: foundService?.price || 0,
            parts: typicalParts,
            totalEstimate,
            currency: 'RUB',
            note: 'Ориентировочная стоимость. Точная цена после диагностики.'
        };
        
        return {
            message: `Ориентировочная стоимость услуги "${foundService?.name || serviceName}":\n\n` +
                    `Работы: ${foundService?.price.toLocaleString('ru-RU')} ₽\n` +
                    (typicalParts.length > 0 ? 
                        `Запчасти: ${totalParts.toLocaleString('ru-RU')} ₽\n` : '') +
                    `\nИтого: ${totalEstimate.toLocaleString('ru-RU')} ₽\n\n` +
                    `*Точная стоимость будет определена после осмотра автомобиля.`,
            type: 'cost_estimate',
            data: estimate,
            suggestedActions: ['Записаться на прием', 'Уточнить стоимость']
        };
    }

    /**
     * Запись на прием (локальная БД)
     */
    private static async handleAppointmentRequest(
        message: string,
        scheduleService?: {
            getAvailableSlots: (date: string) => Promise<AvailableSlot[]>;
            createAppointment: (data: any) => Promise<{ id: number }>;
        }
    ): Promise<AiMechanicResponse> {
        let preferredDate = '';
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        if (message.includes('завтра')) {
            preferredDate = tomorrow.toISOString().split('T')[0];
        } else if (message.includes('сегодня')) {
            preferredDate = today.toISOString().split('T')[0];
        } else {
            preferredDate = tomorrow.toISOString().split('T')[0];
        }
        
        let availableSlots: AvailableSlot[] = [];
        
        if (scheduleService) {
            try {
                availableSlots = await scheduleService.getAvailableSlots(preferredDate);
            } catch (error) {
                logger.error('Ошибка получения слотов:', error);
            }
        }
        
        if (availableSlots.length === 0) {
            availableSlots = [
                { date: preferredDate, time: '09:00' },
                { date: preferredDate, time: '11:00' },
                { date: preferredDate, time: '14:00' },
                { date: preferredDate, time: '16:00' }
            ];
        }
        
        return {
            message: `Доступные слоты на ${new Date(preferredDate).toLocaleDateString('ru-RU', { 
                weekday: 'long', 
                day: 'numeric', 
                month: 'long' 
            })}:\n\n` +
            availableSlots.map((slot, idx) => `${idx + 1}. ${slot.time}`).join('\n') +
            '\n\nВыберите удобное время, и я запишу вас!',
            type: 'appointment_slots',
            data: availableSlots,
            suggestedActions: availableSlots.map((_, idx) => `Выбрать ${availableSlots[idx].time}`)
        };
    }

    /**
     * Обработка общих вопросов через LLM API
     */
    private static async handleGeneralQuestionWithLLM(
        message: string,
        sessionId: number
    ): Promise<AiMechanicResponse> {
        // В реальной системе это идет через бэкенд-прокси
        // Пример структуры запроса:
        
        const llmPrompt = `Ты — опытный автомеханик из автосервиса "АРХАНТ СЕРВИС" в г. Югорск.
Ты вежливый, профессиональный и всегда готов помочь клиенту.

Вопрос клиента: "${message}"

Ответь как профессионал, дай развернутый ответ на русском языке. 
Если нужно уточнение, задай уточняющий вопрос.`;

        try {
            // TODO: Реальный вызов LLM API через бэкенд
            // const response = await fetch('/api/v1/ai-chat/llm', {
            //     method: 'POST',
            //     headers: { 'Content-Type': 'application/json' },
            //     body: JSON.stringify({
            //         message,
            //         sessionId,
            //         provider: this.llmProvider,
            //         context: llmPrompt
            //     })
            // });
            // const data = await response.json();
            
            // Заглушка для демонстрации
            return {
                message: `Извините, интеграция с LLM временно недоступна. Для получения консультации позвоните нам: 89223245555\n\n` +
                        `Я могу помочь вам:\n• Рассчитать стоимость услуг\n• Записаться на прием`,
                type: 'text',
                suggestedActions: ['Узнать стоимость', 'Записаться на прием']
            };
        } catch (error) {
            logger.error('Ошибка обращения к LLM:', error);
            return {
                message: 'Произошла ошибка при обработке запроса. Пожалуйста, позвоните нам: 89223245555',
                type: 'text',
                suggestedActions: []
            };
        }
    }

    /**
     * Создание записи (после подтверждения)
     */
    static async createAppointment(
        request: AppointmentRequest,
        scheduleService?: {
            createAppointment: (data: any) => Promise<{ id: number }>;
        }
    ): Promise<AiMechanicResponse> {
        if (scheduleService) {
            try {
                const result = await scheduleService.createAppointment({
                    serviceId: request.serviceId,
                    serviceName: request.serviceName,
                    preferredDate: request.preferredDate,
                    preferredTime: request.preferredTime,
                    clientName: request.clientName,
                    clientPhone: request.clientPhone,
                    status: 'pending_confirmation',
                    source: 'ai_mechanic'
                });
                
                return {
                    message: `✅ Запись создана!\n\n` +
                            `Услуга: ${request.serviceName}\n` +
                            `Дата: ${request.preferredDate}\n` +
                            `Время: ${request.preferredTime}\n\n` +
                            `Наш менеджер свяжется с вами для подтверждения.`,
                    type: 'appointment_confirmed',
                    data: { appointmentId: result.id },
                    suggestedActions: []
                };
            } catch (error) {
                return {
                    message: 'Произошла ошибка при создании записи. Пожалуйста, позвоните нам: 89223245555',
                    type: 'text',
                    suggestedActions: []
                };
            }
        }
        
        return {
            message: 'Для создания записи позвоните нам: 89223245555',
            type: 'text',
            suggestedActions: []
        };
    }
}

