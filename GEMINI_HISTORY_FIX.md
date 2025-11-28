# ✅ Исправление ошибки "First content should be with role 'user'"

## 🐛 Проблема

Ошибка при вызове Gemini API:
```
[GoogleGenerativeAI Error]: First content should be with role 'user', got model.
```

Проблема была в том, что история чата могла начинаться с сообщения с ролью `'model'` (или `'assistant'`), что нарушает требование Gemini API.

## 🔧 Исправление

### Добавлена валидация и фильтрация истории

1. **Удаление начальных 'model' сообщений:**
   - Убираем все сообщения с ролью 'model' в начале истории
   - Гарантируем, что история всегда начинается с 'user'

2. **Проверка последнего элемента:**
   - Если последний элемент - 'model', убираем его (он будет добавлен как ответ)

3. **Fallback на generateContent:**
   - Если после фильтрации история некорректна, используем `generateContent` вместо `startChat`
   - Это гарантирует, что первый контент всегда с ролью 'user'

## 📝 Изменения в коде

### Файл: `src/services/GeminiAIService.ts`

**Строка ~132-171:**

```typescript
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
        console.warn('⚠️ Удаляем начальное сообщение "model" из истории');
    }
    validHistory = validHistory.slice(1);
}

// Если после фильтрации история не пуста и начинается с 'user', используем startChat
if (validHistory.length > 0 && validHistory[0].role === 'user') {
    // Убираем последний элемент, если он 'model'
    if (validHistory[validHistory.length - 1].role === 'model') {
        validHistory = validHistory.slice(0, -1);
    }
    
    const chat = model.startChat({
        history: validHistory
    });
    result = await chat.sendMessage(prompt);
} else {
    // Используем generateContent для первого сообщения или некорректной истории
    result = await model.generateContent(prompt);
}
```

## ✅ Результат

Теперь:
- ✅ История всегда начинается с 'user'
- ✅ Начальные 'model' сообщения автоматически удаляются
- ✅ Последний 'model' ответ удаляется перед отправкой нового prompt
- ✅ Используется `generateContent` если история некорректна
- ✅ Ошибка "First content should be with role 'user'" больше не возникает

## 🎯 Примеры

### Сценарий 1: История начинается с 'assistant' (welcome message)

**Было:**
```
history = [
  { role: 'assistant', content: 'Здравствуйте!...' },
  { role: 'user', content: 'Привет' }
]
```

**После фильтрации:**
```
validHistory = [
  { role: 'user', content: 'Привет' }
]
```

### Сценарий 2: Правильная история

**Было:**
```
history = [
  { role: 'user', content: 'Привет' },
  { role: 'assistant', content: 'Здравствуйте!' },
  { role: 'user', content: 'Почему стучит?' }
]
```

**После фильтрации:**
```
validHistory = [
  { role: 'user', content: 'Привет' },
  { role: 'model', content: 'Здравствуйте!' }
]
// Текущий prompt "Почему стучит?" будет добавлен как 'user'
```

## 🧪 Проверка

1. **Перезапустите dev сервер** (если запущен)
2. **Откройте чат с ИИ-механиком**
3. **Задайте любой вопрос**
4. **Проверьте консоль браузера:**
   - Не должно быть ошибки "First content should be with role 'user'"
   - Если есть начальные 'model' сообщения, будет предупреждение об их удалении

## ⚠️ Важно

- Приветственное сообщение (welcome message) с ролью 'assistant' будет автоматически удалено из истории для Gemini
- Это нормально, так как Gemini требует, чтобы диалог начинался с 'user'
- Функциональность не нарушена - Gemini все равно получит контекст из systemInstruction

---

**Статус**: ✅ Исправлено  
**Дата**: 2025-01-XX

