// ============================================
// ChatBubble - Виджет ИИ-механика для главной страницы
// ============================================

import React, { useState, useRef, useEffect } from 'react';
import { AiMechanicService } from '../services/AiMechanicService';
import type { ChatMessage, AiMechanicResponse } from '../types/ai-mechanic';
import { logger } from '../services/Logger';

interface ChatBubbleProps {
    services: Array<{
        id: number;
        name: string;
        price: number;
        category: string;
    }>;
    inventory: Array<{
        id: number;
        name: string;
        price: number;
        quantity: number;
    }>;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({ services, inventory }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Инициализация при первом открытии
    useEffect(() => {
        if (isOpen && messages.length === 0) {
            const welcomeMessage: ChatMessage = {
                id: 'welcome',
                role: 'assistant',
                content: 'Здравствуйте! Я ваш виртуальный помощник. Чем могу помочь?\n\nЯ могу:\n• Рассчитать стоимость услуг\n• Записать вас на прием\n• Ответить на вопросы',
                timestamp: new Date().toISOString(),
                metadata: {
                    suggestedActions: ['Узнать стоимость', 'Записаться на прием']
                }
            };
            setMessages([welcomeMessage]);
        }
    }, [isOpen]);

    // Автоскролл при новых сообщениях
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Фокус на input при открытии
    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen]);

    const [sessionId] = useState(() => Date.now()); // Уникальный ID сессии
    
    const handleSendMessage = async () => {
        if (!inputValue.trim() || isLoading) return;

        const userMessage: ChatMessage = {
            id: `user-${Date.now()}`,
            role: 'user',
            content: inputValue,
            timestamp: new Date().toISOString()
        };

        setMessages(prev => [...prev, userMessage]);
        const messageText = inputValue;
        setInputValue('');
        setIsLoading(true);

        try {
            // Используем улучшенный сервис с интеграцией ScheduleService и Gemini AI
            const response = await AiMechanicService.processMessage(
                messageText,
                sessionId,
                services,
                inventory,
                {
                    clientName: undefined, // Можно получить из localStorage
                    clientPhone: undefined
                },
                messages.slice(0, -1) // Передаем историю для контекста Gemini
            );

            const assistantMessage: ChatMessage = {
                id: `assistant-${Date.now()}`,
                role: 'assistant',
                content: response.message,
                timestamp: new Date().toISOString(),
                metadata: {
                    intent: response.type,
                    suggestedActions: response.suggestedActions,
                    data: response.data // Передаем данные (cost_estimate, appointment_slots)
                }
            };

            setMessages(prev => [...prev, assistantMessage]);
            
            // Если получены слоты для записи, обрабатываем действия
            if (response.type === 'appointment_slots' && response.data) {
                // Предложенные действия уже в metadata.suggestedActions
            }
        } catch (error) {
            logger.error('Ошибка обработки сообщения:', error);
            const errorMessage: ChatMessage = {
                id: `error-${Date.now()}`,
                role: 'assistant',
                content: 'Извините, произошла ошибка. Пожалуйста, попробуйте еще раз или позвоните нам: 📞 **89223245555**',
                timestamp: new Date().toISOString()
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSuggestedAction = async (action: string) => {
        // Если это действие записи на прием, обрабатываем специально
        if (action.includes('Записаться на') || action.includes('записаться на')) {
            const timeMatch = action.match(/\d{2}:\d{2}/);
            if (timeMatch) {
                const time = timeMatch[0];
                setInputValue(`записаться на ${time}`);
            } else {
                setInputValue(action);
            }
        } else {
            setInputValue(action);
        }
        
        // Используем requestAnimationFrame для более плавного выполнения
        // и избежания проблем с cleanup
        requestAnimationFrame(() => {
            setTimeout(() => handleSendMessage(), 100);
        });
    };
    
    const handleCreateAppointment = async (date: string, time: string, serviceName: string) => {
        try {
            const response = await AiMechanicService.createAppointment({
                preferredDate: date,
                preferredTime: time,
                serviceName,
                clientName: 'Клиент', // Можно получить из формы
                clientPhone: '' // Можно получить из формы
            });
            
            const message: ChatMessage = {
                id: `appointment-${Date.now()}`,
                role: 'assistant',
                content: response.message,
                timestamp: new Date().toISOString(),
                metadata: {
                    intent: response.type,
                    suggestedActions: []
                }
            };
            
            setMessages(prev => [...prev, message]);
        } catch (error) {
            logger.error('Ошибка создания записи:', error);
        }
    };

    return (
        <>
            {/* Кнопка открытия чата */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-full shadow-2xl shadow-cyan-500/50 hover:shadow-cyan-500/70 flex items-center justify-center text-white transition-all duration-300 transform hover:scale-110 z-50 group"
                    data-chat-bubble="true"
                    aria-label="Открыть чат с ИИ-механиком"
                >
                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white animate-pulse"></span>
                </button>
            )}

            {/* Окно чата */}
            {isOpen && (
                <div className="fixed bottom-6 right-6 w-96 h-[600px] bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col z-50 overflow-hidden">
                    {/* Заголовок */}
                    <div className="bg-gradient-to-r from-cyan-500 to-cyan-600 p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-white font-bold text-lg">ИИ-Механик</h3>
                                <p className="text-cyan-100 text-xs">Всегда готов помочь</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white transition-colors"
                            aria-label="Закрыть чат"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Сообщения */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-900">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                                        msg.role === 'user'
                                            ? 'bg-gradient-to-r from-cyan-500 to-cyan-600 text-white'
                                            : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700'
                                    }`}
                                >
                                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                    
                                    {/* Предложенные действия */}
                                    {msg.metadata?.suggestedActions && msg.metadata.suggestedActions.length > 0 && (
                                        <div className="mt-3 space-y-2">
                                            {msg.metadata.suggestedActions.map((action, idx) => (
                                                <button
                                                    key={idx}
                                                    onClick={() => handleSuggestedAction(action)}
                                                    className="block w-full text-left px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-xs transition-colors"
                                                >
                                                    {action}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                        
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white dark:bg-slate-800 rounded-2xl px-4 py-2 border border-slate-200 dark:border-slate-700">
                                    <div className="flex gap-1">
                                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                    </div>
                                </div>
                            </div>
                        )}
                        
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
                        <div className="flex gap-2">
                            <input
                                ref={inputRef}
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                onKeyPress={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSendMessage();
                                    }
                                }}
                                placeholder="Напишите сообщение..."
                                disabled={isLoading}
                                className="flex-1 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2 text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition disabled:opacity-50"
                            />
                            <button
                                onClick={handleSendMessage}
                                disabled={!inputValue.trim() || isLoading}
                                className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl flex items-center justify-center hover:from-cyan-600 hover:to-cyan-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                aria-label="Отправить сообщение"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

