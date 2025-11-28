# 🚨 КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Таймауты API запросов

## Проблема

Все API запросы таймаутятся:
- `GET /api/reviews/published` - TimeoutError
- `GET /api/user-settings/theme` - TimeoutError
- `GET /api/user-settings/showCrm` - TimeoutError
- `GET /api/user-settings/siteSettings` - TimeoutError
- `POST /api/user-settings` - TimeoutError
- `GET /health` - TimeoutError
- `POST /api/visitors/track` - ERR_CONNECTION_TIMED_OUT

**Это указывает на то, что backend сервер не отвечает или недоступен.**

## ⚡ Быстрое исправление (5 минут)

### Шаг 1: Проверьте статус backend

```bash
# Подключитесь к VPS
ssh root@arxant-servis.ru

# Проверьте статус backend сервиса
systemctl status arxant-crm-backend
```

**Ожидаемый результат:**
```
● arxant-crm-backend.service - Backend для CRM Автосервис
   Loaded: loaded
   Active: active (running)
```

**Если сервис не запущен:**
```bash
# Запустите сервис
systemctl start arxant-crm-backend

# Проверьте статус снова
systemctl status arxant-crm-backend
```

### Шаг 2: Проверьте health endpoint

```bash
# Проверьте health endpoint напрямую
curl http://localhost:3001/health

# Или через домен
curl https://arxant-servis.ru/health
```

**Ожидаемый результат:**
```json
{
  "status": "ok",
  "timestamp": "2025-01-27T...",
  "database": "connected"
}
```

**Если не отвечает:**
```bash
# Проверьте логи backend
journalctl -u arxant-crm-backend -n 50

# Проверьте, что порт 3001 слушается
netstat -tlnp | grep 3001
# или
ss -tlnp | grep 3001
```

### Шаг 3: Проверьте Nginx конфигурацию

```bash
# Проверьте конфигурацию Nginx
nginx -t

# Проверьте, что Nginx проксирует запросы к backend
cat /etc/nginx/sites-available/arxant-crm | grep -A 10 "location /api"
```

**Должно быть:**
```nginx
location /api {
    proxy_pass http://localhost:3001;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_read_timeout 300s;
    proxy_connect_timeout 75s;
}
```

### Шаг 4: Перезапустите сервисы

```bash
# Перезапустите backend
systemctl restart arxant-crm-backend

# Подождите 5 секунд
sleep 5

# Проверьте статус
systemctl status arxant-crm-backend

# Перезагрузите Nginx
systemctl reload nginx
```

### Шаг 5: Проверьте подключение к базе данных

```bash
cd /var/www/arxant-crm/backend

# Проверьте подключение к БД
npx prisma db pull

# Проверьте .env файл
cat .env | grep DATABASE_URL
```

## 🔍 Подробная диагностика

### 1. Проверьте логи backend

```bash
# Последние 100 строк логов
journalctl -u arxant-crm-backend -n 100

# Логи в реальном времени
journalctl -u arxant-crm-backend -f
```

**Ищите ошибки:**
- `ECONNREFUSED` - не может подключиться к БД
- `EADDRINUSE` - порт уже занят
- `Prisma Client` ошибки - проблемы с БД
- `Cannot find module` - проблемы с зависимостями

### 2. Проверьте, что backend запущен

```bash
# Проверьте процесс
ps aux | grep node

# Проверьте порт
lsof -i :3001
# или
netstat -tlnp | grep 3001
```

### 3. Проверьте конфигурацию systemd

```bash
# Проверьте конфигурацию сервиса
cat /etc/systemd/system/arxant-crm-backend.service

# Перезагрузите systemd
systemctl daemon-reload

# Перезапустите сервис
systemctl restart arxant-crm-backend
```

### 4. Проверьте файлы проекта

```bash
cd /var/www/arxant-crm

# Проверьте, что backend собран
ls -la backend/dist/index.js

# Проверьте права доступа
ls -la backend/

# Проверьте .env файл
cat backend/.env | grep -v PASSWORD
```

## 🛠️ Исправление конкретных проблем

### Проблема: Backend не запускается

**Решение:**
```bash
cd /var/www/arxant-crm/backend

# Проверьте зависимости
npm install

# Пересоберите backend
npm run build

# Проверьте, что нет ошибок
npm run build 2>&1 | grep -i error

# Запустите вручную для диагностики
node dist/index.js
```

### Проблема: Ошибка подключения к БД

**Решение:**
```bash
# Проверьте, что PostgreSQL запущен
systemctl status postgresql

# Проверьте подключение
sudo -u postgres psql -U arxant_crm_user -d arxant_crm

# Проверьте DATABASE_URL в .env
cat backend/.env | grep DATABASE_URL
```

### Проблема: Порт 3001 занят

**Решение:**
```bash
# Найдите процесс, использующий порт
lsof -i :3001

# Убейте процесс (если нужно)
kill -9 <PID>

# Или измените порт в .env
# PORT=3002
```

### Проблема: Nginx не проксирует запросы

**Решение:**
```bash
# Проверьте конфигурацию Nginx
nginx -t

# Если есть ошибки, исправьте их
nano /etc/nginx/sites-available/arxant-crm

# Перезагрузите Nginx
systemctl reload nginx
```

## 📋 Чек-лист проверки

- [ ] Backend сервис запущен: `systemctl status arxant-crm-backend`
- [ ] Health endpoint отвечает: `curl http://localhost:3001/health`
- [ ] Порт 3001 слушается: `netstat -tlnp | grep 3001`
- [ ] PostgreSQL запущен: `systemctl status postgresql`
- [ ] Подключение к БД работает: `npx prisma db pull`
- [ ] Nginx конфигурация правильная: `nginx -t`
- [ ] Nginx проксирует `/api` к backend
- [ ] Нет ошибок в логах: `journalctl -u arxant-crm-backend -n 50`

## ✅ После исправления

1. **Проверьте health endpoint:**
   ```bash
   curl https://arxant-servis.ru/health
   ```

2. **Проверьте API endpoint:**
   ```bash
   curl https://arxant-servis.ru/api/users
   ```

3. **Откройте сайт в браузере:**
   - Очистите кеш (Ctrl+Shift+R)
   - Проверьте консоль (F12)
   - Не должно быть таймаутов

## 🔗 Связанные инструкции

- `URGENT_BACKEND_FIX.md` - экстренное исправление backend
- `QUICK_FIX_BACKEND_TIMEOUT.md` - быстрое исправление таймаутов
- `BACKEND_DIAGNOSTICS.md` - подробная диагностика
- `LOGIN_TIMEOUT_FIX_v5.1.5.md` - исправление авторизации

