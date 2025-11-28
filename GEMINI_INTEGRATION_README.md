# 🤖 Интеграция Google Gemini AI в ИИ-Механик

## ✅ Что сделано

Интегрирован рабочий код Google Gemini AI в систему ИИ-механика.

### 1. Установлен пакет
```bash
npm install @google/generative-ai
```

### 2. Создан GeminiAIService
- **Файл**: `src/services/GeminiAIService.ts`
- Адаптирован под существующую архитектуру
- Использует System Instruction из вашего кода
- Поддержка истории диалога

### 3. Интегрирован в AiMechanicService
- Автоматически используется для общих вопросов
- Сохранен гибридный подход (CRM + LLM)
- Fallback логика при недоступности API

### 4. Обновлен ChatBubble
- Передает историю сообщений в Gemini
- Поддерживает контекст диалога

## 🔧 Настройка

### Шаг 1: Получить API ключ Gemini

1. Перейдите на https://aistudio.google.com/app/apikey
2. Создайте новый API ключ
3. Скопируйте ключ

### Шаг 2: Настроить .env

**Для бэкенда (если есть):**
```env
GEMINI_API_KEY=your_actual_api_key_here
```

**Для фронтенда (Vite):**
```env
VITE_GEMINI_API_KEY=your_actual_api_key_here
```

⚠️ **Внимание**: В production рекомендуется использовать бэкенд-прокси для безопасности ключей!

### Шаг 3: Обновить код для бэкенда (рекомендуется)

Для безопасности создайте API endpoint на бэкенде:

```typescript
// backend/api/ai-chat.ts
import { GoogleGenerativeAI } from '@google/generative-ai';

const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(request: Request) {
    const { message, history } = await request.json();
    
    const model = ai.getGenerativeModel({
        model: 'gemini-1.5-flash',
        systemInstruction: SYSTEM_INSTRUCTION
    });
    
    const chat = model.startChat({
        history: history || []
    });
    
    const result = await chat.sendMessage(message);
    const response = await result.response;
    
    return Response.json({ text: response.text() });
}
```

Затем обновите `GeminiAIService.ts`:

```typescript
// Вместо прямого вызова Gemini
const response = await fetch('/api/ai-chat', {
    method: 'POST',
    body: JSON.stringify({ message, history })
});
```

## 📋 System Instruction

Используется ваш оригинальный промпт:

```
Ты — «Архант-Ассистент», дружелюбный, но экспертный ИИ-механик...
```

С полным контекстом компании и функциями.

## 🎯 Как работает

### Гибридный подход:

1. **CRM-запросы** → Локальная БД (мгновенно)
   - "Сколько стоит замена масла?"
   - "Запиши меня на завтра"

2. **Общие вопросы** → Gemini AI (экспертные ответы)
   - "Почему стучит двигатель?"
   - "Как часто менять масло?"
   - "Что лучше, синтетика или полусинтетика?"

### Пример работы:

**Пользователь:** "Почему стучит двигатель?"

**Gemini (через System Instruction):**
```
🔧 Проблема со стуком в двигателе — это серьезный симптом...

Давайте уточним: когда именно стучит? При повороте, 
торможении или на неровностях?

Возможные причины:
• Износ подшипников...
• Проблемы с ГРМ...

💡 Рекомендация: Приезжайте к нам на диагностику...

⚠️ Пожалуйста, помните: я — ИИ-ассистент...
```

## 🔐 Безопасность

### Текущая реализация:
- Ключ читается из переменных окружения
- В браузере можно использовать `VITE_GEMINI_API_KEY`

### Рекомендуется для production:
- Ключи только на бэкенде
- API endpoint `/api/ai-chat` проксирует запросы
- Ключ никогда не попадает в клиентский код

## 📊 Использование

### В ChatBubble (автоматически):

```tsx
<ChatBubble 
    services={services}
    inventory={inventory}
/>
```

Автоматически использует Gemini для общих вопросов.

### Прямое использование:

```typescript
import { GeminiAIService } from './services/GeminiAIService';

const response = await GeminiAIService.getAiResponse(
    'Почему стучит двигатель?',
    chatHistory,
    false // useThinkingMode
);
```

## ⚙️ Настройки

### Модели:
- **gemini-1.5-flash** (по умолчанию) - быстрая
- **gemini-2.0-flash-exp** (thinking mode) - более глубокая обработка

### Thinking Mode:
```typescript
const response = await GeminiAIService.getAiResponse(
    prompt,
    history,
    true // useThinkingMode = true
);
```

## 🐛 Troubleshooting

### Ошибка: "API_KEY environment variable not set"
**Решение:** Добавьте `GEMINI_API_KEY` или `VITE_GEMINI_API_KEY` в `.env`

### Ошибка: "quota exceeded"
**Решение:** Проверьте лимиты API в Google AI Studio

### Ошибка: "model not found"
**Решение:** Используйте доступные модели: `gemini-1.5-flash`, `gemini-1.5-pro`

### Fallback срабатывает всегда
**Решение:** Проверьте что ключ правильно установлен и доступен

## 📝 Чеклист для production

- [ ] API ключ добавлен в `.env`
- [ ] Создан бэкенд-прокси (рекомендуется)
- [ ] Протестированы все типы запросов
- [ ] Настроена обработка ошибок
- [ ] Добавлено логирование
- [ ] Настроены лимиты запросов
- [ ] Проверен fallback механизм

---

**Версия**: 1.0.0  
**Статус**: ✅ Интегрировано  
**Дата**: 2025-01-XX

