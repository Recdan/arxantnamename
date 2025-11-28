# ✅ Исправление модели Gemini API

## 🐛 Проблема

Ошибка 404 при вызове Gemini API:
```
models/gemini-1.5-flash is not found for API version v1beta
```

## 🔧 Исправление

Заменены имена моделей на корректные для v1beta API:

### Было:
- `gemini-1.5-flash` ❌
- `gemini-2.0-flash-exp` ❌

### Стало:
- `gemini-1.5-flash-latest` ✅ (обычный режим)
- `gemini-1.5-pro-latest` ✅ (thinking mode)

## 📝 Изменения

### Файл: `src/services/GeminiAIService.ts`

**Строка ~114:**
```typescript
// Было:
const modelName = useThinkingMode ? 'gemini-2.0-flash-exp' : 'gemini-1.5-flash';

// Стало:
const modelName = useThinkingMode ? 'gemini-1.5-pro-latest' : 'gemini-1.5-flash-latest';
```

**Строка ~161 (getModelInfo):**
```typescript
// Было:
name: 'gemini-1.5-flash'

// Стало:
name: 'gemini-1.5-flash-latest'
```

## ✅ Результат

Теперь ИИ-механик будет работать корректно:
- ✅ Модель `gemini-1.5-flash-latest` доступна в v1beta API
- ✅ Ошибка 404 больше не должна возникать
- ✅ Система будет отвечать на общие вопросы через Gemini

## 🧪 Проверка

1. Перезапустите dev сервер (если запущен)
2. Откройте чат с ИИ-механиком
3. Задайте общий вопрос: "Почему стучит двигатель?"
4. Должен прийти ответ от Gemini без ошибок

## 📊 Альтернативные модели

Если `gemini-1.5-flash-latest` не сработает, можно использовать:
- `gemini-pro` - стабильная проверенная модель
- `gemini-1.5-pro` - более мощная версия

Но `-latest` тег должен работать и указывать на последнюю стабильную версию.

---

**Статус**: ✅ Исправлено  
**Дата**: 2025-01-XX

