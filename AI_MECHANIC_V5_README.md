# 🤖 Модуль 5: Гибридный ИИ-Механик (v5 - Production Ready)

## 🎯 Обзор

Гибридный ИИ-Механик — это интеллектуальный помощник, который комбинирует:
1. **Внутреннюю БД CRM** — для точных данных (цены, запись)
2. **Внешний LLM API** — для экспертных ответов на общие вопросы

Это превращает ИИ-механика из простого "поисковика по базе" в настоящего **эксперта-консультанта**.

## 🔧 Архитектура

### Два источника данных:

```
┌─────────────────────────────────────┐
│   ИИ-Механик (AiMechanicService)    │
└───────────┬─────────────────────────┘
            │
    ┌───────┴───────┐
    │               │
    ▼               ▼
┌─────────┐    ┌──────────┐
│  CRM БД │    │ LLM API  │
│ (Local) │    │ (External)│
└─────────┘    └──────────┘
    │               │
    │               │
    ▼               ▼
Стоимость      Экспертные
Запись         ответы
```

## 📋 Функциональность

### 1. Классификация запросов

ИИ автоматически определяет тип запроса:

#### Тип 1: CRM-запросы
- **"Сколько стоит замена масла?"** → Локальная БД
- **"Запиши меня на завтра"** → ScheduleService
- **"Статус моего заказа"** → WorkOrder lookup

#### Тип 2: Общие вопросы
- **"Почему стучит двигатель?"** → LLM API
- **"Как часто менять масло?"** → LLM API
- **"Что лучше, синтетика или полусинтетика?"** → LLM API

### 2. Маршрутизация

#### Для CRM-запросов:

**Расчет цены:**
```typescript
// Поиск в локальной БД
const service = services.find(s => s.name.includes('масло'));
const parts = inventory.filter(i => i.name.includes('масло'));
const total = service.price + parts.reduce((sum, p) => sum + p.price, 0);
```

**Запись на прием:**
```typescript
// Получение слотов
const slots = await ScheduleService.getAvailableSlots(date);
// Создание записи
const appointment = await ScheduleService.createAppointment(data);
```

#### Для общих вопросов:

**Проксирование в LLM:**
```typescript
const systemPrompt = `Ты — опытный автомеханик из автосервиса "${COMPANY_NAME}".
Ответь на вопрос клиента профессионально.`;

const response = await callLLMAPI(systemPrompt + userQuestion);
```

## 🗄️ База данных

### Таблицы для ИИ-Механика:

```sql
-- Сессии чата
CREATE TABLE ai_chat_sessions (
    id SERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES users(id),
    client_phone VARCHAR(50),
    started_at TIMESTAMP,
    total_messages INTEGER,
    created_appointment_id INTEGER REFERENCES appointments(id)
);

-- Сообщения
CREATE TABLE ai_chat_messages (
    id SERIAL PRIMARY KEY,
    session_id INTEGER REFERENCES ai_chat_sessions(id),
    role VARCHAR(20) CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT,
    intent VARCHAR(50), -- 'cost_estimate', 'appointment_request', 'general_question'
    response_type VARCHAR(50),
    llm_used BOOLEAN, -- Использован ли внешний LLM
    metadata JSONB
);
```

## 💻 Реализация

### AiMechanicService

```typescript
class AiMechanicService {
    // Основной метод
    static async processMessage(
        userMessage: string,
        sessionId: number,
        services: Service[],
        inventory: InventoryItem[],
        context?: AiMechanicContext
    ): Promise<AiMechanicResponse>
    
    // Классификация
    private static classifyRequest(message: string): 'crm_query' | 'general_question'
    
    // Обработка CRM-запросов
    private static handleCrmQuery(...): Promise<AiMechanicResponse>
    
    // Обработка общих вопросов через LLM
    private static handleGeneralQuestionWithLLM(...): Promise<AiMechanicResponse>
    
    // Расчет стоимости
    private static handleCostEstimate(...): AiMechanicResponse
    
    // Запись на прием
    private static handleAppointmentRequest(...): Promise<AiMechanicResponse>
    
    // Вызов LLM API
    private static callLLMAPI(...): Promise<string>
}
```

### ScheduleService

```typescript
class ScheduleService {
    // Получить доступные слоты
    static async getAvailableSlots(date: string): Promise<AvailableSlot[]>
    
    // Создать запись
    static async createAppointment(data: AppointmentData): Promise<{ id: number }>
    
    // Проверить доступность
    static async checkAvailability(...): Promise<boolean>
}
```

## 🔐 Безопасность

### API ключи в .env:

```env
LLM_API_KEY=YOUR_LLM_API_KEY_HERE
LLM_PROVIDER=gemini  # или 'openai', 'anthropic'
```

### Важно:
- **НЕ** хранить ключи в коде
- Все запросы к LLM идут через **бэкенд-прокси** (`/api/v1/ai-chat/llm`)
- Ключи проверяются на сервере

## 🎨 UI Компонент

### ChatBubble

Виджет чата с:
- Фиксированной кнопкой в правом нижнем углу
- Модальным окном чата
- Поддержкой markdown в сообщениях
- Предложенными действиями
- Анимациями и переходами

### Кнопка на главной

```tsx
<button onClick={() => openChatBubble()}>
    Пообщаться с ИИ-механиком
</button>
```

Расположена рядом с кнопкой "Как добраться".

## 📊 Примеры использования

### Пример 1: Расчет стоимости

**Пользователь:** "Сколько стоит замена масла?"

**ИИ:** 
```
💰 Ориентировочная стоимость

Услуга: Замена масла
Работы: 1,500 ₽
Запчасти:
• Моторное масло 5W-30: 4,500 ₽
• Фильтр масляный: 800 ₽

Итого: 6,800 ₽

Ориентировочная стоимость. Точная цена определяется после диагностики.
```

### Пример 2: Общий вопрос

**Пользователь:** "Почему стучит двигатель?"

**ИИ (через LLM):**
```
🔧 Проблема со стуком в двигателе — это серьезный симптом...

Возможные причины:
• Износ подшипников
• Проблемы с ГРМ
• Неисправность водяного насоса
• Детонация двигателя

💡 Рекомендация: Приезжайте к нам на диагностику...
```

### Пример 3: Запись на прием

**Пользователь:** "Хочу записаться на диагностику завтра"

**ИИ:**
```
📅 Доступные слоты

Дата: завтра, 15 января

1. 🕐 09:00
2. 🕐 11:00
3. 🕐 14:00
4. 🕐 16:00

💬 Напишите номер времени...
```

## 🔄 Интеграция с другими модулями

### Связи:

- **Services** → Расчет стоимости
- **Inventory** → Подбор запчастей
- **ScheduleService** → Получение слотов
- **Appointments** → Создание записи
- **WorkOrders** → Статус заказа (будущее)

## 🚀 Развертывание

### 1. Настройка .env

```env
LLM_API_KEY=your_key_here
LLM_PROVIDER=gemini
```

### 2. Бэкенд-прокси (требуется)

Создайте эндпоинт `/api/v1/ai-chat/llm`:

```typescript
POST /api/v1/ai-chat/llm
{
    "message": "системный промпт + вопрос",
    "sessionId": 12345,
    "provider": "gemini"
}

Response:
{
    "response": "ответ от LLM"
}
```

### 3. Инициализация

```typescript
// ChatBubble автоматически использует AiMechanicService
<ChatBubble 
    services={services}
    inventory={inventory}
/>
```

## ⚠️ Fallback логика

Если LLM недоступен, используется встроенная база знаний:

```typescript
private static generateFallbackResponse(userQuestion: string): string {
    // Ответы на популярные вопросы
    if (question.includes('стучит')) {
        return 'Ответ про стук...';
    }
    // и т.д.
}
```

## 📈 Метрики и аналитика

Все взаимодействия сохраняются в БД:
- Количество сессий
- Типы запросов (CRM vs Общие)
- Использование LLM
- Успешность создания записей

## 🎯 Преимущества гибридного подхода

1. **Точность**: CRM-данные всегда актуальны
2. **Экспертность**: LLM дает развернутые ответы
3. **Быстродействие**: CRM-запросы мгновенные
4. **Экономия**: LLM используется только для общих вопросов
5. **Безопасность**: Ключи на бэкенде

---

**Версия**: 5.0.0  
**Статус**: Production Ready  
**Дата**: 2025-01-XX

