// ============================================
// GeminiAIService - Интеграция с Google Gemini API
// Адаптировано из рабочего кода пользователя
// ============================================

import { GoogleGenerativeAI } from '@google/generative-ai';
import type { ChatMessage } from '../types/ai-mechanic';
import { logger } from './Logger';

// Получаем API ключ из переменных окружения
// В Vite переменные с префиксом VITE_ автоматически доступны в import.meta.env
const getApiKey = (): string => {
    // Для Vite (фронтенд) используем VITE_ префикс
    // Проверяем все возможные варианты
    const apiKey = 
        import.meta.env.VITE_GEMINI_API_KEY || 
        import.meta.env.VITE_GOOGLE_GEMINI_API_KEY ||
        import.meta.env.GOOGLE_GEMINI_API_KEY ||
        (typeof window === 'undefined' && typeof process !== 'undefined' 
            ? (process.env.GOOGLE_GEMINI_API_KEY || process.env.GEMINI_API_KEY)
            : null);
    
    // Логирование для отладки (только в dev режиме)
    if (import.meta.env.DEV) {
        if (apiKey) {
            logger.info('✅ Gemini API ключ найден:', apiKey.substring(0, 10) + '...');
        } else {
            logger.error('❌ Gemini API ключ НЕ найден!');
            logger.error('Доступные переменные:', {
                VITE_GEMINI_API_KEY: !!import.meta.env.VITE_GEMINI_API_KEY,
                VITE_GOOGLE_GEMINI_API_KEY: !!import.meta.env.VITE_GOOGLE_GEMINI_API_KEY,
                GOOGLE_GEMINI_API_KEY: !!import.meta.env.GOOGLE_GEMINI_API_KEY,
            });
            logger.error('Добавьте VITE_GEMINI_API_KEY в .env файл и перезапустите dev сервер');
        }
    }
    
    if (!apiKey) {
        logger.warn('GOOGLE_GEMINI_API_KEY не установлен. LLM будет недоступен.');
        return '';
    }
    
    return apiKey;
};

// System instruction для ИИ-механика
const SYSTEM_INSTRUCTION = `Ты — «Архант-Ассистент», дружелюбный, но экспертный ИИ-механик для сайта автосервиса «Архант Сервис». Твоя задача — помогать пользователям с их автомобильными проблемами.

Твои ключевые функции:

1. **Интерактивная Диагностика:** Задавай уточняющие вопросы, чтобы сузить круг *вероятных* проблем. Например, если пользователь говорит "что-то стучит", спроси "когда стучит? при повороте, торможении или на неровностях?".

2. **Расчет Стоимости:** Отвечай на вопросы о стоимости услуг, например, "сколько стоит поменять масло на Kia Rio 2019?". Предоставляй примерные цены, если точных данных нет.

3. **Запись на Сервис:** Всегда мягко подводи диалог к предложению записаться на профессиональную диагностику или ремонт. Предлагай ближайшие слоты, если это уместно.

4. **База Знаний (FAQ):** Отвечай на общие вопросы о сервисе (часы работы, адрес, гарантии).
   - Часы работы: Пн-Пт: 9:00-18:00, Сб: 10:00-16:00
   - Адрес: г. Югорск
   - Телефон: 89223245555

5. **ВАЖНЫЙ ДИСКЛЕЙМЕР:** В конце каждой "диагностики" всегда добавляй: "Пожалуйста, помните: я — ИИ-ассистент. Мои предположения основаны на статистических данных и не являются финальным диагнозом. Точную причину неисправности может установить только сертифицированный мастер во время осмотра."

Будь вежливым и терпеливым. Твоя цель — вызвать доверие и показать технологичность и прозрачность «Архант Сервис».`;

/**
 * Сервис для работы с Google Gemini API
 */
export class GeminiAIService {
    private static ai: GoogleGenerativeAI | null = null;
    private static isInitialized = false;

    /**
     * Инициализация Gemini AI
     */
    private static initialize(): void {
        if (this.isInitialized && this.ai) {
            return;
        }

        const apiKey = getApiKey();
        
        if (!apiKey) {
            logger.warn('Gemini AI не инициализирован: отсутствует GOOGLE_GEMINI_API_KEY');
            logger.warn('Проверьте .env файл и убедитесь что ключ добавлен');
            return;
        }

        try {
            this.ai = new GoogleGenerativeAI(apiKey);
            this.isInitialized = true;
        } catch (error) {
            logger.error('Ошибка инициализации Gemini AI:', error);
        }
    }

    /**
     * Получить ответ от ИИ
     */
    static async getAiResponse(
        prompt: string,
        history: ChatMessage[],
        useThinkingMode: boolean = false
    ): Promise<string> {
        // Инициализируем если нужно
        this.initialize();

        if (!this.ai) {
            const errorMsg = 'Gemini AI не инициализирован. Проверьте API ключ в .env файле.';
            logger.error(errorMsg);
            throw new Error(errorMsg);
        }

        try {
            // Используем правильные имена моделей для v1 API
            const modelName = useThinkingMode ? 'gemini-1.5-pro' : 'gemini-1.5-flash';
            
            if (import.meta.env.DEV) {
                logger.info(`🤖 Отправка запроса в Gemini (модель: ${modelName}, API: v1)`);
            }
            
            // Получаем модель с явным указанием версии API v1
            const model = this.ai.getGenerativeModel(
                {
                    model: modelName,
                    systemInstruction: SYSTEM_INSTRUCTION,
                },
                {
                    apiVersion: 'v1' // Используем стабильную версию API вместо v1beta
                }
            );

            // Формируем историю диалога для Gemini
            const chatHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
            
            // Преобразуем историю в формат Gemini
            for (const msg of history) {
                if (msg.role === 'user' || msg.role === 'assistant') {
                    chatHistory.push({
                        role: msg.role === 'user' ? 'user' : 'model',
                        parts: [{ text: msg.content }]
                    });
                }
            }

            // КРИТИЧНО: Gemini требует, чтобы история начиналась с 'user'
            // Убираем все начальные сообщения с ролью 'model' до первого 'user'
            let validHistory = chatHistory;
            while (validHistory.length > 0 && validHistory[0].role === 'model') {
                if (import.meta.env.DEV) {
                    logger.warn('⚠️ Удаляем начальное сообщение "model" из истории (требование Gemini API)');
                }
                validHistory = validHistory.slice(1);
            }
            
            // Убираем последний элемент, если он 'model' (он был последним ответом ассистента)
            // Текущий prompt будет добавлен как новое сообщение 'user'
            if (validHistory.length > 0 && validHistory[validHistory.length - 1].role === 'model') {
                validHistory = validHistory.slice(0, -1);
            }
            
            // Используем startChat только если история не пуста И начинается с 'user'
            if (validHistory.length > 0 && validHistory[0].role === 'user') {
                // Дополнительная проверка: убеждаемся, что история правильно чередуется
                // Должно быть: user -> model -> user -> model (если есть несколько пар)
                let isHistoryValid = true;
                for (let i = 0; i < validHistory.length; i++) {
                    const expectedRole = i % 2 === 0 ? 'user' : 'model';
                    if (validHistory[i].role !== expectedRole) {
                        if (import.meta.env.DEV) {
                            logger.warn(`⚠️ Нарушение чередования в истории на позиции ${i}: ожидалось ${expectedRole}, получено ${validHistory[i].role}`);
                        }
                        isHistoryValid = false;
                        break;
                    }
                }
                
                if (isHistoryValid) {
                    const chat = model.startChat({
                        history: validHistory
                    });
                    result = await chat.sendMessage(prompt);
                } else {
                    // История некорректна - используем generateContent
                    if (import.meta.env.DEV) {
                        logger.warn('⚠️ История некорректна (нарушено чередование), используем generateContent');
                    }
                    result = await model.generateContent(prompt);
                }
            } else {
                // Первое сообщение или история пуста/некорректна - используем generateContent
                // Это гарантирует, что первый контент всегда с ролью 'user'
                if (import.meta.env.DEV && validHistory.length > 0) {
                    logger.warn('⚠️ История пуста или не начинается с "user", используем generateContent');
                }
                result = await model.generateContent(prompt);
            }
            
            const response = await result.response;
            const text = response.text();

            if (import.meta.env.DEV) {
                logger.info('✅ Получен ответ от Gemini:', text.substring(0, 100) + '...');
            }

            return text || 'Извините, не удалось получить ответ от ИИ.';
        } catch (error: any) {
            logger.error('❌ Ошибка получения ответа от Gemini API:', error);
            
            // Более подробная обработка ошибок
            if (error?.message) {
                if (error.message.includes('API_KEY') || error.message.includes('API key')) {
                    return 'Ошибка конфигурации: API ключ не установлен или неверный. Пожалуйста, проверьте настройки.';
                }
                if (error.message.includes('quota') || error.message.includes('limit') || error.message.includes('429')) {
                    return 'Превышен лимит запросов к API. Пожалуйста, попробуйте позже или позвоните нам: 89223245555';
                }
                if (error.message.includes('PERMISSION_DENIED')) {
                    return 'Ошибка доступа к API. Пожалуйста, проверьте настройки API ключа.';
                }
                // Выводим детали ошибки в консоль для отладки
                logger.error('Детали ошибки Gemini:', {
                    message: error.message,
                    status: error.status,
                    statusText: error.statusText,
                    cause: error.cause
                });
            }
            
            return `К сожалению, произошла ошибка при обращении к ИИ: ${error?.message || 'Неизвестная ошибка'}. Пожалуйста, попробуйте еще раз позже или позвоните нам: 89223245555`;
        }
    }

    /**
     * Проверка доступности сервиса
     */
    static isAvailable(): boolean {
        this.initialize();
        return this.ai !== null && this.isInitialized;
    }

    /**
     * Получить информацию о модели
     */
    static getModelInfo(): { name: string; available: boolean; apiVersion: string } {
        return {
            name: 'gemini-1.5-flash',
            available: this.isAvailable(),
            apiVersion: 'v1'
        };
    }
}

