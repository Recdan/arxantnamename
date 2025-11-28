# 🔍 Аудит CORS и CSRF настроек

## 📋 Результаты проверки

### ✅ CORS настройки (Backend)

**Файл:** `backend/src/index.ts`

**Текущая конфигурация:**
```typescript
const corsOrigin = process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:5173';
app.use(cors({
    origin: corsOrigin,
    credentials: true, // Разрешаем отправку cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
}));
```

**✅ Положительные моменты:**
- Поддержка обоих вариантов: `CORS_ORIGIN` и `FRONTEND_URL`
- `credentials: true` - правильно для работы с cookies
- Все необходимые методы разрешены
- Заголовок `X-CSRF-Token` разрешен

**⚠️ Потенциальные проблемы:**
1. **Один origin:** Если используется несколько доменов (например, www и без www), нужно поддерживать массив origins
2. **Нет проверки на production:** В production должен быть строгий контроль origins

**🔧 Рекомендации:**
```typescript
// Улучшенная версия для production
const allowedOrigins = process.env.CORS_ORIGIN 
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
    : [process.env.FRONTEND_URL || 'http://localhost:5173'];

app.use(cors({
    origin: (origin, callback) => {
        // В development разрешаем все origins
        if (process.env.NODE_ENV !== 'production' || !origin) {
            return callback(null, true);
        }
        
        // В production проверяем список разрешенных origins
        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
}));
```

### ✅ CSRF настройки (Backend)

**Файл:** `backend/src/middleware/csrf.ts`

**Текущая конфигурация:**
- Публичные endpoints пропускаются: `/api/auth/login`, `/api/auth/register`, `/api/auth/validate`, `/api/csrf-token`, `/health`
- GET, HEAD, OPTIONS запросы пропускаются
- Double Submit Cookie pattern используется правильно
- Токен устанавливается в cookie с `httpOnly: false` (правильно для чтения фронтендом)
- `sameSite: 'strict'` - правильно для защиты от CSRF

**✅ Положительные моменты:**
- Публичные endpoints правильно исключены из CSRF защиты
- Правильная проверка токенов (cookie и header должны совпадать)
- Поддержка отключения через `DISABLE_CSRF=true` для разработки

**⚠️ Потенциальные проблемы:**
1. **sameSite: 'strict'** может блокировать cookies при переходе с другого домена
   - Для production с HTTPS можно использовать `sameSite: 'lax'`
   - Для development можно использовать `sameSite: 'none'` с `secure: false`

**🔧 Рекомендации:**
```typescript
// Улучшенная версия
res.cookie('X-CSRF-Token', token, {
    httpOnly: false,
    sameSite: process.env.NODE_ENV === 'production' ? 'lax' : 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/'
});
```

### ✅ Клиентская часть (ApiService)

**Файл:** `src/services/ApiService.ts`

**Текущая реализация:**
- CSRF токен инициализируется при создании экземпляра
- Токен получается из cookie или через API endpoint
- Токен добавляется в заголовок `X-CSRF-Token` для изменяющих запросов
- Публичные endpoints (login, register) не требуют CSRF токена (правильно)

**✅ Положительные моменты:**
- Правильная инициализация CSRF токена
- Retry механизм для получения токена
- Автоматическое обновление токена при ошибке 403
- `credentials: 'include'` используется правильно

**⚠️ Потенциальные проблемы:**
1. **Инициализация токена:** Может не успеть инициализироваться до первого запроса
2. **Cookie не читается:** Если cookie установлена с `sameSite: 'strict'`, может не читаться в некоторых случаях

**🔧 Рекомендации:**
- Добавить проверку готовности CSRF токена перед критичными запросами
- Улучшить обработку ошибок при чтении cookie

### ✅ Клиентская часть (AuthModal)

**Файл:** `src/components/AuthModal.tsx`

**Текущая реализация:**
- Использует `apiService.login()` и `apiService.register()`
- Правильная валидация данных
- Правильная обработка ошибок

**✅ Положительные моменты:**
- Валидация данных перед отправкой
- Правильная обработка ответов
- Сохранение токена в localStorage

**⚠️ Потенциальные проблемы:**
- Нет явной проверки CORS ошибок
- Нет явной проверки CSRF ошибок (хотя они не должны возникать для публичных endpoints)

## 🔍 Найденные проблемы

### 1. CORS может не работать при несовпадении origin

**Проблема:**
Если фронтенд работает на `https://example.com`, а backend ожидает `https://www.example.com`, CORS будет блокировать запросы.

**Решение:**
- Убедиться, что `CORS_ORIGIN` в `.env` точно соответствует URL фронтенда
- Поддержать несколько origins через запятую

### 2. CSRF cookie может не читаться

**Проблема:**
Если cookie установлена с `sameSite: 'strict'`, она может не читаться при переходе с другого домена или в некоторых браузерах.

**Решение:**
- Использовать `sameSite: 'lax'` для production
- Убедиться, что фронтенд и backend на одном домене (или поддоменах)

### 3. Инициализация CSRF токена может быть асинхронной

**Проблема:**
CSRF токен инициализируется асинхронно, но первый запрос может произойти до завершения инициализации.

**Решение:**
- Уже реализовано: проверка `csrfTokenInitialized` перед критичными запросами
- Улучшить: добавить явное ожидание инициализации

## 📝 Рекомендации по исправлению

### 1. Улучшить CORS конфигурацию

```typescript
// backend/src/index.ts
const allowedOrigins = process.env.CORS_ORIGIN 
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
    : [process.env.FRONTEND_URL || 'http://localhost:5173'];

app.use(cors({
    origin: (origin, callback) => {
        if (process.env.NODE_ENV !== 'production' || !origin) {
            return callback(null, true);
        }
        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            logger.warn('CORS: Origin не разрешен', { origin, allowedOrigins });
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
}));
```

### 2. Улучшить CSRF cookie настройки

```typescript
// backend/src/middleware/csrf.ts
res.cookie('X-CSRF-Token', token, {
    httpOnly: false,
    sameSite: process.env.NODE_ENV === 'production' ? 'lax' : 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/'
});
```

### 3. Улучшить инициализацию CSRF токена в ApiService

```typescript
// src/services/ApiService.ts
private async ensureCsrfTokenInitialized(): Promise<void> {
    if (!this.csrfTokenInitialized && !this.csrfTokenInitializing) {
        await this.initializeCsrfTokenWithRetry(3);
    }
    // Ждем завершения инициализации, если она идет
    while (this.csrfTokenInitializing) {
        await new Promise(resolve => setTimeout(resolve, 100));
    }
}
```

## ✅ Итоговый вывод

**CORS настройки:** ✅ Работают правильно, но можно улучшить для production

**CSRF настройки:** ✅ Работают правильно, публичные endpoints правильно исключены

**Клиентская часть:** ✅ Работает правильно, но можно улучшить обработку ошибок

**Основные проблемы:**
1. CORS origin должен точно совпадать с URL фронтенда
2. CSRF cookie может не читаться в некоторых случаях из-за `sameSite: 'strict'`
3. Инициализация CSRF токена может быть асинхронной

**Рекомендации:**
- Проверить, что `CORS_ORIGIN` в `.env` точно соответствует URL фронтенда
- Изменить `sameSite` на `lax` для production
- Улучшить обработку ошибок CORS и CSRF в клиентской части

