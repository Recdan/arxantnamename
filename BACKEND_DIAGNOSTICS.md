# 🔍 Диагностика проблем с backend сервером

## Проблема: Все API запросы таймаутятся

Если вы видите ошибки типа:
- `TimeoutError: signal timed out`
- `TypeError: Failed to fetch`
- `net::ERR_CONNECTION_TIMED_OUT`

Это означает, что backend сервер не отвечает на запросы.

## 📋 Пошаговая диагностика

### Шаг 1: Проверьте статус backend сервиса

```bash
systemctl status arxant-crm-backend
```

**Ожидаемый результат:**
```
● arxant-crm-backend.service - Arxant CRM Backend
   Loaded: loaded (/etc/systemd/system/arxant-crm-backend.service; enabled; vendor preset: enabled)
   Active: active (running) since ...
```

**Если сервис не запущен:**
```bash
# Запустите сервис
systemctl start arxant-crm-backend

# Проверьте статус снова
systemctl status arxant-crm-backend
```

### Шаг 2: Проверьте логи backend

```bash
journalctl -u arxant-crm-backend -n 50 --no-pager
```

**Что искать:**
- ✅ `🚀 Сервер запущен на порту 3001` - сервер запустился
- ✅ `✅ Prisma Client инициализирован` - Prisma работает
- ❌ Ошибки подключения к БД
- ❌ Ошибки при запуске
- ❌ Ошибки импорта модулей

**Если видите ошибки:**
1. Скопируйте полный вывод логов
2. Проверьте файл `.env` в `backend/`
3. Проверьте подключение к базе данных

### Шаг 3: Проверьте health endpoint напрямую

```bash
curl http://localhost:3001/health
```

**Ожидаемый результат:**
```json
{
  "status": "ok",
  "timestamp": "2025-01-27T...",
  "database": "connected"
}
```

**Если получаете ошибку:**
- `Connection refused` - backend не запущен
- `Timeout` - backend зависает
- `{"database": "disconnected"}` - проблема с подключением к БД

### Шаг 4: Проверьте доступность порта

```bash
netstat -tlnp | grep 3001
# или
ss -tlnp | grep 3001
```

**Ожидаемый результат:**
```
tcp  0  0  0.0.0.0:3001  0.0.0.0:*  LISTEN  12345/node
```

**Если порт не слушается:**
- Backend не запущен или упал
- Проверьте логи: `journalctl -u arxant-crm-backend -n 50`

### Шаг 5: Проверьте подключение к базе данных

```bash
cd /var/www/arxant-crm/backend
npx prisma db pull
```

**Если ошибка подключения:**
1. Проверьте, что PostgreSQL запущен:
   ```bash
   systemctl status postgresql
   ```

2. Проверьте `DATABASE_URL` в `backend/.env`:
   ```bash
   cat backend/.env | grep DATABASE_URL
   ```

3. Проверьте подключение вручную:
   ```bash
   psql -U arxant_crm_user -d arxant_crm -h localhost
   ```

### Шаг 6: Проверьте конфигурацию Nginx

```bash
# Проверьте конфигурацию
nginx -t

# Проверьте, что проксирование настроено правильно
cat /etc/nginx/sites-available/arxant-crm | grep -A 10 "location /api"
```

**Ожидаемый результат:**
```nginx
location /api {
    proxy_pass http://localhost:3001;
    ...
}
```

**Если конфигурация неправильная:**
1. Пересоздайте конфигурацию через `install.sh`
2. Или исправьте вручную и перезагрузите Nginx:
   ```bash
   nginx -t
   systemctl reload nginx
   ```

### Шаг 7: Проверьте health endpoint через Nginx

```bash
curl http://localhost/health
# или
curl https://arxant-servis.ru/health
```

**Ожидаемый результат:**
```json
{
  "status": "ok",
  "timestamp": "...",
  "database": "connected"
}
```

**Если не работает:**
- Проверьте логи Nginx:
  ```bash
  tail -f /var/log/nginx/error.log
  ```

## 🛠️ Решение типичных проблем

### Проблема 1: Backend сервис не запускается

**Решение:**

1. Проверьте логи:
   ```bash
   journalctl -u arxant-crm-backend -n 50
   ```

2. Проверьте, что backend собран:
   ```bash
   ls -la /var/www/arxant-crm/backend/dist/index.js
   ```

3. Если файл отсутствует, пересоберите:
   ```bash
   cd /var/www/arxant-crm/backend
   npm run build
   ```

4. Проверьте файл `.env`:
   ```bash
   cat /var/www/arxant-crm/backend/.env
   ```

5. Перезапустите сервис:
   ```bash
   systemctl restart arxant-crm-backend
   systemctl status arxant-crm-backend
   ```

### Проблема 2: Backend запущен, но не отвечает

**Решение:**

1. Проверьте, что порт слушается:
   ```bash
   netstat -tlnp | grep 3001
   ```

2. Проверьте health endpoint:
   ```bash
   curl http://localhost:3001/health
   ```

3. Если зависает, проверьте подключение к БД:
   ```bash
   cd /var/www/arxant-crm/backend
   npx prisma db pull
   ```

4. Если БД недоступна, проверьте PostgreSQL:
   ```bash
   systemctl status postgresql
   systemctl start postgresql  # если не запущен
   ```

### Проблема 3: Ошибки подключения к базе данных

**Решение:**

1. Проверьте, что PostgreSQL запущен:
   ```bash
   systemctl status postgresql
   ```

2. Проверьте `DATABASE_URL`:
   ```bash
   cat /var/www/arxant-crm/backend/.env | grep DATABASE_URL
   ```

3. Проверьте подключение:
   ```bash
   psql -U arxant_crm_user -d arxant_crm -h localhost
   ```

4. Если не подключается, проверьте пароль и права:
   ```bash
   sudo -u postgres psql -c "\du"
   ```

### Проблема 4: Nginx не проксирует запросы

**Решение:**

1. Проверьте конфигурацию Nginx:
   ```bash
   nginx -t
   ```

2. Проверьте, что location /api настроен:
   ```bash
   grep -A 5 "location /api" /etc/nginx/sites-available/arxant-crm
   ```

3. Перезагрузите Nginx:
   ```bash
   systemctl reload nginx
   ```

4. Проверьте логи Nginx:
   ```bash
   tail -f /var/log/nginx/error.log
   ```

## 🔄 Быстрое исправление

Если ничего не помогает, выполните полный перезапуск:

```bash
# Остановите сервисы
systemctl stop arxant-crm-backend

# Проверьте PostgreSQL
systemctl status postgresql
systemctl start postgresql  # если не запущен

# Пересоберите backend (если нужно)
cd /var/www/arxant-crm/backend
npm run build

# Запустите backend
systemctl start arxant-crm-backend

# Проверьте статус
systemctl status arxant-crm-backend

# Проверьте health endpoint
sleep 5
curl http://localhost:3001/health

# Перезагрузите Nginx
systemctl reload nginx

# Проверьте через Nginx
curl http://localhost/health
```

## 📞 Если проблема не решена

1. Соберите полную информацию:
   ```bash
   # Статус сервисов
   systemctl status arxant-crm-backend
   systemctl status postgresql
   systemctl status nginx
   
   # Логи backend
   journalctl -u arxant-crm-backend -n 100
   
   # Логи Nginx
   tail -n 50 /var/log/nginx/error.log
   
   # Health check
   curl -v http://localhost:3001/health
   curl -v http://localhost/health
   ```

2. Проверьте конфигурацию:
   ```bash
   cat /var/www/arxant-crm/backend/.env
   cat /etc/systemd/system/arxant-crm-backend.service
   cat /etc/nginx/sites-available/arxant-crm | grep -A 10 "location /api"
   ```

3. Сохраните всю информацию для анализа

