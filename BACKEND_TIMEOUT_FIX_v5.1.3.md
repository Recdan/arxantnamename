# 🚨 КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Таймауты API и недоступность backend v5.1.3

## Проблема

После установки на VPS все API запросы таймаутятся:
- `TimeoutError: signal timed out`
- `TypeError: Failed to fetch`
- `net::ERR_CONNECTION_TIMED_OUT`

Backend сервер не отвечает на запросы, что приводит к:
- Невозможности загрузки данных
- Использованию fallback данных
- Полной неработоспособности CRM системы

## ✅ Решение

### 1. Улучшена обработка ошибок в backend

**Файл:** `backend/src/index.ts`

**Добавлено:**
- Обработка необработанных исключений (`uncaughtException`)
- Обработка необработанных промисов (`unhandledRejection`)
- Graceful shutdown при получении SIGTERM/SIGINT
- Логирование всех запросов с временем выполнения
- Улучшенный health check с проверкой подключения к БД

```typescript
// Обработка необработанных исключений
process.on('uncaughtException', (error) => {
    console.error('❌ Необработанное исключение:', error);
    // Не завершаем процесс, чтобы сервер продолжал работать
});

// Обработка необработанных промисов
process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Необработанный промис:', reason);
    // Не завершаем процесс, чтобы сервер продолжал работать
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('🛑 Получен SIGTERM, завершение работы...');
    await prisma.$disconnect();
    process.exit(0);
});
```

### 2. Улучшен health check endpoint

**Файл:** `backend/src/index.ts`

**Изменено:**
- Health check теперь проверяет подключение к базе данных
- Возвращает статус подключения к БД
- Не блокирует запуск сервера, если БД временно недоступна

```typescript
// Health check с проверкой базы данных
app.get('/health', async (req, res) => {
    try {
        // Быстрая проверка подключения к БД
        await prisma.$queryRaw`SELECT 1`;
        res.json({ 
            status: 'ok', 
            timestamp: new Date().toISOString(),
            database: 'connected'
        });
    } catch (error) {
        console.error('❌ Ошибка подключения к БД:', error);
        res.status(503).json({ 
            status: 'error', 
            timestamp: new Date().toISOString(),
            database: 'disconnected',
            error: 'Database connection failed'
        });
    }
});
```

### 3. Улучшена конфигурация systemd сервиса

**Файл:** `install.sh` (функция `create_systemd_services`)

**Добавлено:**
- Таймауты для запуска и остановки (`TimeoutStartSec=60`, `TimeoutStopSec=30`)
- Логирование в systemd journal (`StandardOutput=journal`, `StandardError=journal`)
- Ограничения ресурсов (`LimitNOFILE=65536`, `MemoryLimit=2G`)
- Зависимость от PostgreSQL (`Requires=postgresql.service`)
- Проверка статуса сервиса после запуска
- Проверка доступности health endpoint

```ini
[Unit]
Description=Arxant CRM Backend
After=network.target postgresql.service
Requires=postgresql.service

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=${PROJECT_PATH}/backend
Environment="NODE_ENV=production"
Environment="PORT=${BACKEND_PORT}"
EnvironmentFile=${PROJECT_PATH}/backend/.env
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=${PROJECT_NAME}-backend
TimeoutStartSec=60
TimeoutStopSec=30

# Ограничения ресурсов
LimitNOFILE=65536
MemoryLimit=2G
```

### 4. Улучшена проверка установки

**Файл:** `install.sh` (функция `verify_installation`)

**Добавлено:**
- Проверка статуса systemd сервиса
- Детальная проверка health endpoint с анализом ответа
- Проверка подключения к базе данных через health check
- Проверка доступности API endpoints
- Вывод последних логов при ошибках

## 🔍 Диагностика проблем

### Проверка статуса backend сервиса

```bash
systemctl status arxant-crm-backend
```

### Просмотр логов backend

```bash
journalctl -u arxant-crm-backend -f
```

### Проверка последних 50 строк логов

```bash
journalctl -u arxant-crm-backend -n 50
```

### Проверка health endpoint

```bash
curl http://localhost:3001/health
```

Ожидаемый ответ:
```json
{
  "status": "ok",
  "timestamp": "2025-01-27T...",
  "database": "connected"
}
```

### Проверка доступности порта

```bash
netstat -tlnp | grep 3001
# или
ss -tlnp | grep 3001
```

### Проверка подключения к базе данных

```bash
cd /var/www/arxant-crm/backend
npx prisma db pull
```

## 🛠️ Решение типичных проблем

### Проблема: Backend сервис не запускается

**Решение:**
1. Проверьте логи: `journalctl -u arxant-crm-backend -n 50`
2. Проверьте, что база данных запущена: `systemctl status postgresql`
3. Проверьте файл `.env` в `backend/`: `cat backend/.env`
4. Проверьте, что порт 3001 свободен: `netstat -tlnp | grep 3001`
5. Перезапустите сервис: `systemctl restart arxant-crm-backend`

### Проблема: Backend не отвечает на запросы

**Решение:**
1. Проверьте, что сервис запущен: `systemctl is-active arxant-crm-backend`
2. Проверьте health endpoint: `curl http://localhost:3001/health`
3. Проверьте логи на ошибки: `journalctl -u arxant-crm-backend -n 50`
4. Проверьте подключение к БД через health check
5. Перезапустите сервис: `systemctl restart arxant-crm-backend`

### Проблема: Ошибки подключения к базе данных

**Решение:**
1. Проверьте, что PostgreSQL запущен: `systemctl status postgresql`
2. Проверьте `DATABASE_URL` в `backend/.env`
3. Проверьте права доступа пользователя БД
4. Проверьте подключение: `psql -U arxant_crm_user -d arxant_crm`

## 📝 Изменения в коде

### backend/src/index.ts
- Добавлена обработка необработанных исключений и промисов
- Добавлен graceful shutdown
- Улучшен health check с проверкой БД
- Добавлено логирование запросов
- Добавлена инициализация Prisma Client с обработкой ошибок

### install.sh
- Улучшена конфигурация systemd сервиса
- Добавлены таймауты и ограничения ресурсов
- Добавлена проверка статуса сервиса после запуска
- Улучшена функция `verify_installation`

## ✅ Результат

После применения этих исправлений:
- Backend сервер корректно обрабатывает ошибки
- Health check показывает статус подключения к БД
- Systemd сервис правильно запускается и перезапускается
- Улучшена диагностика проблем через логи
- Сервер не падает при временных проблемах с БД

## 🔄 Обновление

Для применения исправлений:

1. Обновите код:
   ```bash
   cd /var/www/arxant-crm
   git pull
   ```

2. Пересоберите backend:
   ```bash
   cd backend
   npm run build
   ```

3. Перезапустите сервис:
   ```bash
   systemctl restart arxant-crm-backend
   ```

4. Проверьте статус:
   ```bash
   systemctl status arxant-crm-backend
   curl http://localhost:3001/health
   ```

