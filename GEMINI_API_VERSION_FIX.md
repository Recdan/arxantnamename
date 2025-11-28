# ✅ Исправление версии API Gemini с v1beta на v1

## 🐛 Проблема

Ошибка 404 при вызове Gemini API:
```
[404] models/gemini-1.5-flash-latest is not found for API version v1beta
```

Проблема была в том, что SDK по умолчанию использует `v1beta` API, где некоторые модели недоступны.

## 🔧 Исправление

### 1. Изменена версия API на v1

Добавлен параметр `apiVersion: 'v1'` в `RequestOptions` при вызове `getGenerativeModel`:

**Было:**
```typescript
const model = this.ai.getGenerativeModel({
    model: modelName,
    systemInstruction: SYSTEM_INSTRUCTION,
});
```

**Стало:**
```typescript
const model = this.ai.getGenerativeModel(
    {
        model: modelName,
        systemInstruction: SYSTEM_INSTRUCTION,
    },
    {
        apiVersion: 'v1' // Явно указываем стабильную версию API
    }
);
```

### 2. Обновлены имена моделей

Используются стандартные имена моделей без `-latest` тега:

- **Обычный режим:** `gemini-1.5-flash`
- **Thinking mode:** `gemini-1.5-pro`

## 📝 Изменения в коде

### Файл: `src/services/GeminiAIService.ts`

**Строка ~114-125:**
```typescript
// Было:
const modelName = useThinkingMode ? 'gemini-1.5-pro-latest' : 'gemini-1.5-flash-latest';
const model = this.ai.getGenerativeModel({
    model: modelName,
    systemInstruction: SYSTEM_INSTRUCTION,
});

// Стало:
const modelName = useThinkingMode ? 'gemini-1.5-pro' : 'gemini-1.5-flash';
const model = this.ai.getGenerativeModel(
    {
        model: modelName,
        systemInstruction: SYSTEM_INSTRUCTION,
    },
    {
        apiVersion: 'v1' // ✅ Явное указание версии API
    }
);
```

## ✅ Результат

Теперь:
- ✅ Используется стабильная версия API `v1` вместо `v1beta`
- ✅ Модели `gemini-1.5-flash` и `gemini-1.5-pro` доступны в v1
- ✅ Ошибка 404 больше не должна возникать
- ✅ Система будет отвечать на общие вопросы через Gemini

## 🧪 Проверка

1. **Перезапустите dev сервер** (обязательно!)
   ```bash
   # Остановите (Ctrl+C)
   npm run dev
   ```

2. **Откройте чат с ИИ-механиком**

3. **Задайте общий вопрос:**
   - "Почему стучит двигатель?"
   - "Как часто менять масло?"

4. **Проверьте консоль браузера:**
   - Должно быть: `🤖 Отправка запроса в Gemini (модель: gemini-1.5-flash, API: v1)`
   - Не должно быть ошибок 404

## 📊 Почему это работает

### v1beta vs v1:

- **v1beta** - экспериментальная версия API с новыми функциями
- **v1** - стабильная версия API с проверенными моделями

### Модели в v1 API:

- ✅ `gemini-1.5-flash` - быстрая и эффективная
- ✅ `gemini-1.5-pro` - более мощная для сложных задач
- ✅ `gemini-pro` - классическая стабильная модель

## 🎯 Альтернативные варианты (если нужно)

Если по какой-то причине `gemini-1.5-flash` не работает, можно использовать:

```typescript
const modelName = 'gemini-pro'; // Самая стабильная модель
```

## ⚠️ Важно

После изменений **обязательно перезапустите dev сервер**, иначе изменения не применятся!

---

**Статус**: ✅ Исправлено  
**Версия API**: v1 (стабильная)  
**Дата**: 2025-01-XX

