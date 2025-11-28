# 🚨 СРОЧНОЕ ИСПРАВЛЕНИЕ: Backend не отвечает

## ⚠️ Проблема

Все API запросы таймаутятся, backend сервер не отвечает на запросы.

## ⚡ НЕМЕДЛЕННЫЕ ДЕЙСТВИЯ (выполните на VPS)

### Шаг 1: Подключитесь к VPS

```bash
ssh root@arxant-servis.ru
# или
ssh ваш_пользователь@ваш_ip
```

### Шаг 2: Проверьте статус backend сервиса

```bash
systemctl status arxant-crm-backend
```

**Если сервис не запущен или упал:**

```bash
# Запустите сервис
systemctl start arxant-crm-backend

# Проверьте статус
systemctl status arxant-crm-backend
```

**Если сервис не запускается, проверьте логи:**

```bash
journalctl -u arxant-crm-backend -n 100 --no-pager
```

### Шаг 3: Проверьте health endpoint

```bash
curl http://localhost:3001/health
```

**Ожидаемый результат:**
```json
{"status":"ok","timestamp":"...","database":"connected"}
```

**Если не работает:**

```bash
# Проверьте, что порт слушается
netstat -tlnp | grep 3001
# или
ss -tlnp | grep 3001
```

### Шаг 4: Проверьте PostgreSQL

```bash
systemctl status postgresql
```

**Если PostgreSQL не запущен:**

```bash
systemctl start postgresql
systemctl status postgresql
```

### Шаг 5: Перезапустите backend

```bash
systemctl restart arxant-crm-backend
sleep 5
systemctl status arxant-crm-backend
curl http://localhost:3001/health
```

### Шаг 6: Проверьте через Nginx

```bash
curl http://localhost/health
# или
curl https://arxant-servis.ru/health
```

## 🔍 Если backend не запускается

### Проверьте логи

```bash
journalctl -u arxant-crm-backend -n 100 --no-pager
```

**Что искать:**
- ✅ `🚀 Сервер запущен на порту 3001` - сервер работает
- ✅ `✅ Prisma Client инициализирован` - Prisma работает
- ❌ Ошибки подключения к БД
- ❌ Ошибки при запуске
- ❌ Ошибки импорта модулей

### Проверьте, что backend собран

```bash
ls -la /var/www/arxant-crm/backend/dist/index.js
```

**Если файл отсутствует:**

```bash
cd /var/www/arxant-crm/backend
npm run build
systemctl restart arxant-crm-backend
```

### Проверьте файл .env

```bash
cat /var/www/arxant-crm/backend/.env
```

**Проверьте:**
- `DATABASE_URL` - правильный ли?
- `PORT=3001` - установлен ли?
- `NODE_ENV=production` - установлен ли?

### Проверьте подключение к БД

```bash
cd /var/www/arxant-crm/backend
npx prisma db pull
```

**Если ошибка подключения:**

```bash
# Проверьте, что PostgreSQL запущен
systemctl status postgresql

# Проверьте подключение вручную
psql -U arxant_crm_user -d arxant_crm -h localhost
```

## 🛠️ Полное перезапуск (если ничего не помогает)

```bash
# 1. Остановите backend
systemctl stop arxant-crm-backend

# 2. Запустите PostgreSQL (если не запущен)
systemctl start postgresql
systemctl status postgresql

# 3. Проверьте подключение к БД
cd /var/www/arxant-crm/backend
cat .env | grep DATABASE_URL
npx prisma db pull

# 4. Пересоберите backend (если нужно)
npm run build

# 5. Запустите backend
systemctl start arxant-crm-backend

# 6. Проверьте статус
sleep 5
systemctl status arxant-crm-backend

# 7. Проверьте health endpoint
curl http://localhost:3001/health

# 8. Перезагрузите Nginx
systemctl reload nginx

# 9. Проверьте через Nginx
curl http://localhost/health
```

## 📋 Быстрая проверка всех компонентов

```bash
# Backend сервис
systemctl is-active arxant-crm-backend && echo "✅ Backend активен" || echo "❌ Backend не активен"

# PostgreSQL
systemctl is-active postgresql && echo "✅ PostgreSQL активен" || echo "❌ PostgreSQL не активен"

# Nginx
systemctl is-active nginx && echo "✅ Nginx активен" || echo "❌ Nginx не активен"

# Health endpoint
curl -s http://localhost:3001/health | grep -q "ok" && echo "✅ Backend отвечает" || echo "❌ Backend не отвечает"

# Порт 3001
netstat -tlnp | grep 3001 && echo "✅ Порт 3001 слушается" || echo "❌ Порт 3001 не слушается"
```

## 🆘 Если проблема не решена

1. **Соберите информацию:**
   ```bash
   # Статус всех сервисов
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

2. **Проверьте конфигурацию:**
   ```bash
   cat /var/www/arxant-crm/backend/.env
   cat /etc/systemd/system/arxant-crm-backend.service
   cat /etc/nginx/sites-available/arxant-crm | grep -A 10 "location /api"
   ```

3. **Сохраните всю информацию для анализа**

## ✅ После исправления

1. Проверьте health endpoint:
   ```bash
   curl https://arxant-servis.ru/health
   ```

2. Откройте сайт в браузере и проверьте консоль (F12)

3. Убедитесь, что нет ошибок таймаута

## 📚 Дополнительная документация

- `QUICK_FIX_BACKEND_TIMEOUT.md` - быстрая инструкция
- `BACKEND_DIAGNOSTICS.md` - подробная диагностика
- `BACKEND_TIMEOUT_FIX_v5.1.3.md` - технические детали исправления

