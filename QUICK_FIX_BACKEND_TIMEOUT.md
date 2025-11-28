# 🚨 БЫСТРОЕ ИСПРАВЛЕНИЕ: Таймауты API

## ⚠️ КРИТИЧНО: Backend не отвечает!

Все API запросы таймаутятся, backend сервер не отвечает на запросы.

**Это проблема на VPS, не в коде frontend!**

## 🚨 СРОЧНО: Выполните на VPS прямо сейчас!

## ⚡ Быстрое решение (5 минут)

### 1. Подключитесь к VPS по SSH

```bash
ssh root@arxant-servis.ru
# или
ssh ваш_пользователь@ваш_ip
```

### 2. Проверьте статус backend сервиса

```bash
systemctl status arxant-crm-backend
```

**Если сервис не запущен или упал:**

```bash
# Проверьте логи
journalctl -u arxant-crm-backend -n 50

# Запустите сервис
systemctl start arxant-crm-backend

# Проверьте статус снова
systemctl status arxant-crm-backend
```

### 3. Проверьте health endpoint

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

# Если порт не слушается, проверьте логи
journalctl -u arxant-crm-backend -n 100
```

### 4. Проверьте PostgreSQL

```bash
systemctl status postgresql
```

**Если PostgreSQL не запущен:**

```bash
systemctl start postgresql
systemctl status postgresql
```

### 5. Перезапустите backend

```bash
systemctl restart arxant-crm-backend
sleep 5
curl http://localhost:3001/health
```

### 6. Проверьте через Nginx

```bash
curl http://localhost/health
# или
curl https://arxant-servis.ru/health
```

## 🔍 Если проблема не решена

### Проверьте логи backend

```bash
journalctl -u arxant-crm-backend -f
```

**Что искать:**
- ✅ `🚀 Сервер запущен на порту 3001` - сервер работает
- ✅ `✅ Prisma Client инициализирован` - Prisma работает
- ❌ Ошибки подключения к БД
- ❌ Ошибки при запуске

### Проверьте подключение к БД

```bash
cd /var/www/arxant-crm/backend
cat .env | grep DATABASE_URL
npx prisma db pull
```

### Пересоберите backend (если нужно)

```bash
cd /var/www/arxant-crm/backend
npm run build
systemctl restart arxant-crm-backend
```

### Проверьте конфигурацию Nginx

```bash
nginx -t
systemctl reload nginx
```

## 📋 Полная диагностика

См. файл `BACKEND_DIAGNOSTICS.md` для подробной диагностики.

## 🚨 Если ничего не помогает

См. файл `URGENT_BACKEND_FIX.md` для экстренного исправления.

## ✅ После исправления

1. Проверьте health endpoint:
   ```bash
   curl https://arxant-servis.ru/health
   ```

2. Откройте сайт в браузере и проверьте консоль (F12)

3. Убедитесь, что нет ошибок таймаута

## 🆘 Если ничего не помогает

Выполните полный перезапуск:

```bash
# Остановите все
systemctl stop arxant-crm-backend

# Запустите PostgreSQL
systemctl start postgresql

# Пересоберите backend
cd /var/www/arxant-crm/backend
npm run build

# Запустите backend
systemctl start arxant-crm-backend

# Проверьте
sleep 5
systemctl status arxant-crm-backend
curl http://localhost:3001/health

# Перезагрузите Nginx
systemctl reload nginx
```

