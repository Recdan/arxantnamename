# 🔍 Анализ ошибок и проблем

## 📋 Типичные ошибки и их решения

### 1. CORS ошибки

**Симптомы:**
```
Access to fetch at 'https://example.com/api/auth/login' from origin 'https://www.example.com' 
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present
```

**Причины:**
- Origin фронтенда не совпадает с `CORS_ORIGIN` в `.env`
- Разница между `www.example.com` и `example.com`
- Разница между `http://` и `https://`

**Решение:**
1. Проверьте `CORS_ORIGIN` в `backend/.env`:
   ```bash
   grep CORS_ORIGIN /var/www/arxant-crm/backend/.env
   ```

2. Убедитесь, что origin точно совпадает с URL фронтенда:
   ```env
   CORS_ORIGIN=https://arxant-servis.ru
   # ИЛИ для нескольких доменов:
   CORS_ORIGIN=https://arxant-servis.ru,https://www.arxant-servis.ru
   ```

3. Перезапустите backend:
   ```bash
   sudo systemctl restart arxant-crm-backend
   ```

### 2. CSRF ошибки

**Симптомы:**
```
403 Forbidden
{
  "success": false,
  "error": "CSRF токен отсутствует или недействителен"
}
```

**Причины:**
- CSRF токен не был получен перед запросом
- Cookie с CSRF токеном не читается (sameSite: 'strict')
- Токен в cookie не совпадает с токеном в заголовке

**Решение:**
1. Проверьте, что CSRF токен инициализируется:
   - Откройте консоль браузера
   - Проверьте cookie `X-CSRF-Token`
   - Проверьте, что токен отправляется в заголовке `X-CSRF-Token`

2. Для публичных endpoints (login, register) CSRF не требуется - они правильно исключены

3. Если проблема с cookie, проверьте:
   - Фронтенд и backend на одном домене
   - Используется HTTPS в production
   - `sameSite: 'lax'` для production (уже исправлено)

### 3. Ошибки подключения к БД

**Симптомы:**
```
Error: P1001: Can't reach database server
Error: connect ECONNREFUSED
```

**Причины:**
- PostgreSQL не запущен
- Неправильный `DATABASE_URL`
- Проблемы с сетью

**Решение:**
1. Проверьте PostgreSQL:
   ```bash
   sudo systemctl status postgresql
   ```

2. Проверьте `DATABASE_URL`:
   ```bash
   grep DATABASE_URL /var/www/arxant-crm/backend/.env
   ```

3. Проверьте подключение:
   ```bash
   cd /var/www/arxant-crm/backend
   npx prisma db pull
   ```

### 4. Ошибки JWT

**Симптомы:**
```
401 Unauthorized
{
  "error": "Неверный или истекший токен"
}
```

**Причины:**
- JWT_SECRET не установлен или использует дефолтное значение
- Токен истек (7 дней)
- Токен не отправляется в заголовке

**Решение:**
1. Проверьте JWT_SECRET:
   ```bash
   grep JWT_SECRET /var/www/arxant-crm/backend/.env
   ```

2. Если использует дефолтное значение, обновите:
   ```bash
   JWT_SECRET=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-64)
   sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|" /var/www/arxant-crm/backend/.env
   sudo systemctl restart arxant-crm-backend
   ```

3. Проверьте, что токен отправляется:
   - Откройте Network tab в DevTools
   - Проверьте заголовок `Authorization: Bearer <token>`

### 5. Ошибки валидации

**Симптомы:**
```
400 Bad Request
{
  "success": false,
  "error": "Email обязателен для заполнения"
}
```

**Причины:**
- Данные не отправляются правильно
- Валидация на клиенте не совпадает с валидацией на сервере

**Решение:**
1. Проверьте данные в Network tab
2. Убедитесь, что валидация на клиенте совпадает с сервером
3. Проверьте нормализацию данных (trim, toLowerCase)

### 6. Ошибки таймаута

**Симптомы:**
```
TimeoutError: The operation was aborted due to timeout
ERR_CONNECTION_TIMED_OUT
```

**Причины:**
- Сервер не отвечает
- Медленное соединение
- Проблемы с сетью

**Решение:**
1. Проверьте доступность сервера:
   ```bash
   curl http://localhost:3001/health
   ```

2. Проверьте логи backend:
   ```bash
   sudo journalctl -u arxant-crm-backend -f
   ```

3. Увеличьте таймауты (уже сделано: 30-45 секунд)

## 🔍 Диагностика проблем

### Шаг 1: Проверьте логи backend

```bash
sudo journalctl -u arxant-crm-backend -n 100
```

Ищите:
- Ошибки подключения к БД
- Ошибки CORS
- Ошибки CSRF
- Ошибки валидации

### Шаг 2: Проверьте логи браузера

Откройте DevTools (F12) → Console

Ищите:
- CORS ошибки
- Network ошибки
- JavaScript ошибки

### Шаг 3: Проверьте Network tab

Откройте DevTools (F12) → Network

Проверьте:
- Статус код ответа
- Заголовки запроса (Authorization, X-CSRF-Token)
- Тело ответа (error message)

### Шаг 4: Проверьте конфигурацию

```bash
cd /var/www/arxant-crm/backend
cat .env | grep -E "CORS_ORIGIN|JWT_SECRET|DATABASE_URL|DISABLE_REDIS"
```

## 📝 Чек-лист исправления ошибок

- [ ] Проверены логи backend
- [ ] Проверены логи браузера
- [ ] Проверен Network tab
- [ ] Проверена конфигурация (.env)
- [ ] Проверено подключение к БД
- [ ] Проверен CORS origin
- [ ] Проверен JWT_SECRET
- [ ] Проверена таблица User
- [ ] Проверены зависимости
- [ ] Проект пересобран
- [ ] Backend перезапущен

## ✅ Исправления применены

1. ✅ CORS: Поддержка нескольких origins через запятую
2. ✅ CSRF: `sameSite: 'lax'` для production
3. ✅ ApiService: Ожидание инициализации CSRF токена
4. ✅ Улучшена обработка ошибок CORS и CSRF

