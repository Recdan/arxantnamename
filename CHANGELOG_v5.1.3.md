# CHANGELOG v5.1.3

## 🚨 КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Таймауты API и недоступность backend

### Дата: 2025-01-27

## ✨ Что нового в v5.1.3

### Критические исправления:

1. **КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Таймауты API и недоступность backend**
   - Улучшена обработка ошибок в backend (необработанные исключения и промисы)
   - Добавлен graceful shutdown при остановке сервера
   - Улучшен health check с проверкой подключения к БД
   - Добавлено логирование всех запросов с временем выполнения
   - Улучшена конфигурация systemd сервиса (таймауты, логирование, ограничения ресурсов)
   - Добавлена проверка доступности backend после запуска
   - Улучшена функция проверки установки

2. **Диагностика проблем**
   - Создан файл `BACKEND_TIMEOUT_FIX_v5.1.3.md` с подробными инструкциями
   - Добавлены команды для диагностики проблем с backend
   - Улучшено логирование в systemd journal

## 📝 Детальные изменения

### backend/src/index.ts

**Добавлено:**
- Обработка необработанных исключений (`uncaughtException`)
- Обработка необработанных промисов (`unhandledRejection`)
- Graceful shutdown при получении SIGTERM/SIGINT
- Логирование всех запросов с временем выполнения
- Улучшенный health check с проверкой подключения к БД
- Инициализация Prisma Client с обработкой ошибок
- Обработка ошибок сервера (EACCES, EADDRINUSE)

**Изменено:**
- Health check теперь проверяет подключение к базе данных
- Сервер слушает на `0.0.0.0` для доступности извне
- Улучшена обработка ошибок middleware

### install.sh

**Добавлено:**
- Таймауты для запуска и остановки systemd сервиса
- Логирование в systemd journal
- Ограничения ресурсов (LimitNOFILE, MemoryLimit)
- Зависимость от PostgreSQL (`Requires=postgresql.service`)
- Проверка статуса сервиса после запуска
- Проверка доступности health endpoint
- Детальная проверка health endpoint с анализом ответа
- Проверка подключения к базе данных через health check
- Проверка доступности API endpoints

**Изменено:**
- Версия скрипта обновлена до `5.1.3`
- Улучшена функция `create_systemd_services`
- Улучшена функция `verify_installation`

### INSTALLATION_GUIDE_V5.md

**Добавлено:**
- Раздел "Что нового в v5.1.3"
- Подраздел "Проблема: Таймауты API и недоступность backend"
- Команды для диагностики проблем с backend
- Ссылки на `BACKEND_TIMEOUT_FIX_v5.1.3.md`

**Изменено:**
- Версия обновлена до `v5.1.3`
- Обновлено содержание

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

## 📦 Файлы изменений

- `backend/src/index.ts` - улучшена обработка ошибок и логирование
- `install.sh` - улучшена конфигурация systemd и проверка установки
- `INSTALLATION_GUIDE_V5.md` - добавлена информация о v5.1.3
- `BACKEND_TIMEOUT_FIX_v5.1.3.md` - подробная инструкция по исправлению
- `CHANGELOG_v5.1.3.md` - этот файл

## ✅ Результат

После применения этих исправлений:
- Backend сервер корректно обрабатывает ошибки
- Health check показывает статус подключения к БД
- Systemd сервис правильно запускается и перезапускается
- Улучшена диагностика проблем через логи
- Сервер не падает при временных проблемах с БД
- API запросы не таймаутятся при нормальной работе сервера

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

## 📚 Дополнительная документация

- `BACKEND_TIMEOUT_FIX_v5.1.3.md` - подробная инструкция по исправлению таймаутов
- `INSTALLATION_GUIDE_V5.md` - полная инструкция по установке
- `CHANGELOG_v5.1.2.md` - изменения в предыдущей версии

