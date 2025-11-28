# Защита от CSRF атак

## Обзор

Реализована полная защита от CSRF (Cross-Site Request Forgery) атак с использованием паттерна Double Submit Cookie.

## Как это работает

### Паттерн Double Submit Cookie

1. **Генерация токена**: Сервер генерирует криптографически стойкий случайный токен
2. **Отправка в cookie**: Токен отправляется клиенту в HTTP-only cookie с флагом `SameSite: strict`
3. **Отправка в заголовке**: Клиент отправляет тот же токен в заголовке `X-CSRF-Token` при изменяющих запросах
4. **Проверка на сервере**: Сервер сравнивает токен из cookie и заголовка - они должны совпадать

### Почему это безопасно

- Злонамеренный сайт не может прочитать cookie из-за Same-Origin Policy
- Злонамеренный сайт не может установить cookie для другого домена
- Даже если злонамеренный сайт знает токен, он не может отправить его в cookie (только в заголовке)
- Сервер проверяет соответствие обоих токенов

## Реализация

### Backend

#### 1. Middleware (`backend/src/middleware/csrf.ts`)

- `generateCsrfToken()` - генерация криптографически стойкого токена
- `setCsrfToken()` - установка токена в cookie для всех запросов
- `csrfProtection()` - проверка CSRF токена для изменяющих запросов
- `getCsrfToken()` - endpoint для получения CSRF токена

#### 2. Интеграция в `backend/src/index.ts`

```typescript
// Cookie parser
app.use(cookieParser());

// Установка CSRF токена для всех запросов
app.use(setCsrfToken);

// Endpoint для получения CSRF токена
app.get('/api/csrf-token', getCsrfToken);

// CSRF защита для всех API routes (кроме auth)
app.use('/api/auth', authRoutes);
app.use(csrfProtection); // Применяется ко всем остальным routes
```

#### 3. Настройка CORS

```typescript
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true, // Разрешаем отправку cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
}));
```

### Frontend

#### 1. ApiService (`src/services/ApiService.ts`)

- Автоматическое получение CSRF токена при инициализации
- Автоматическая отправка CSRF токена в заголовке `X-CSRF-Token` для всех изменяющих запросов
- Автоматическое обновление токена при ошибке 403 (CSRF)
- Использование `credentials: 'include'` для отправки cookies

#### 2. Инициализация в App.tsx

```typescript
// Получаем CSRF токен при загрузке приложения
useEffect(() => {
    getCsrfToken().catch(err => {
        logger.warn('Не удалось получить CSRF токен при загрузке', 'App', err);
    });
}, []);
```

## Защищенные запросы

CSRF защита применяется ко всем изменяющим запросам:
- ✅ POST (создание)
- ✅ PUT (обновление)
- ✅ DELETE (удаление)
- ✅ PATCH (частичное обновление)

Не защищаются (не изменяют состояние):
- ❌ GET (чтение)
- ❌ HEAD (метаданные)
- ❌ OPTIONS (CORS preflight)

## Исключения

CSRF защита не применяется к:
- `/api/auth/login` - вход в систему
- `/api/auth/register` - регистрация
- `/api/auth/validate` - валидация токена
- `/api/csrf-token` - получение CSRF токена
- `/health` - health check

## Настройка cookie

```typescript
res.cookie('X-CSRF-Token', token, {
    httpOnly: false, // false - чтобы фронтенд мог прочитать из cookie
    sameSite: 'strict', // Защита от CSRF
    secure: process.env.NODE_ENV === 'production', // HTTPS только в production
    maxAge: 24 * 60 * 60 * 1000, // 24 часа
    path: '/'
});
```

## Обработка ошибок

### На фронтенде

Если запрос возвращает 403 с ошибкой CSRF:
1. Автоматически запрашивается новый CSRF токен
2. Запрос повторяется с новым токеном
3. Если повторный запрос успешен, ошибка не показывается пользователю

### На бэкенде

Все попытки обхода CSRF защиты логируются:
```typescript
logger.warn('CSRF защита: токены не совпадают', {
    path: req.path,
    method: req.method,
    ip: req.ip
});
```

## Установка зависимостей

```bash
cd backend
npm install cookie-parser
npm install --save-dev @types/cookie-parser
```

## Тестирование

### Проверка работы CSRF защиты

1. **Правильный запрос**:
   ```javascript
   fetch('/api/work-orders', {
       method: 'POST',
       headers: {
           'Content-Type': 'application/json',
           'X-CSRF-Token': tokenFromCookie,
           'Authorization': 'Bearer jwt-token'
       },
       credentials: 'include',
       body: JSON.stringify(data)
   });
   ```
   ✅ Должен пройти успешно

2. **Запрос без CSRF токена**:
   ```javascript
   fetch('/api/work-orders', {
       method: 'POST',
       headers: {
           'Content-Type': 'application/json',
           'Authorization': 'Bearer jwt-token'
       },
       credentials: 'include',
       body: JSON.stringify(data)
   });
   ```
   ❌ Должен вернуть 403

3. **Запрос с неверным CSRF токеном**:
   ```javascript
   fetch('/api/work-orders', {
       method: 'POST',
       headers: {
           'Content-Type': 'application/json',
           'X-CSRF-Token': 'wrong-token',
           'Authorization': 'Bearer jwt-token'
       },
       credentials: 'include',
       body: JSON.stringify(data)
   });
   ```
   ❌ Должен вернуть 403

## Безопасность

### Преимущества реализации

1. ✅ **Криптографически стойкие токены** - используются `crypto.randomBytes(32)`
2. ✅ **SameSite: strict** - защита от CSRF на уровне браузера
3. ✅ **Автоматическое обновление** - токен обновляется при ошибках
4. ✅ **Логирование** - все попытки обхода логируются
5. ✅ **Гибкая настройка** - можно отключить для разработки

### Дополнительные меры безопасности

1. **HTTPS в production** - `secure: true` в production
2. **Ограничение по времени** - токен действителен 24 часа
3. **Проверка на каждом запросе** - токен проверяется для каждого изменяющего запроса
4. **CORS настройки** - ограничение источников запросов

## Отключение для разработки

Если нужно временно отключить CSRF защиту (только для разработки):

```typescript
// В backend/src/middleware/csrf.ts
export const csrfProtection = (req, res, next) => {
    if (process.env.DISABLE_CSRF === 'true') {
        return next();
    }
    // ... остальной код
};
```

**ВАЖНО**: Никогда не отключайте CSRF защиту в production!

## Рекомендации

1. ✅ Всегда используйте HTTPS в production
2. ✅ Регулярно обновляйте зависимости
3. ✅ Мониторьте логи на предмет попыток обхода защиты
4. ✅ Используйте короткое время жизни токена (24 часа - оптимально)
5. ✅ Не отключайте CSRF защиту в production

## Статус реализации

✅ **Завершено:**
- Middleware для CSRF защиты
- Интеграция в backend
- Автоматическая работа на фронтенде
- Обработка ошибок и обновление токенов
- Документация

✅ **Готово к использованию**

