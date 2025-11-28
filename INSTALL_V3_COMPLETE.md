# 🚀 Полная инструкция по установке CRM Автосервис v3.0.0

## 📋 Что изменилось в v3.0.0

### ⚠️ КРИТИЧЕСКИЕ ИЗМЕНЕНИЯ:

1. **Полностью серверная архитектура**
   - ВСЕ данные хранятся ТОЛЬКО на сервере (PostgreSQL)
   - НЕТ локальной базы данных (localStorage удален для критических данных)
   - НЕТ риска потери данных при очистке браузера

2. **Регистрация пользователей**
   - Регистрация идет через API, не через localStorage
   - Исправлена проблема обнуления данных при регистрации

3. **Синхронизация данных**
   - Автоматическая синхронизация между устройствами
   - Все изменения сохраняются на сервер
   - Данные загружаются с сервера при каждом открытии

## 🎯 Требования

- Ubuntu 20.04, 22.04 или 24.04
- Минимум 2GB RAM
- Минимум 10GB свободного места
- Доменное имя (для SSL)
- Права root (sudo)

## 📦 Шаг 1: Подготовка сервера

### 1.1 Подключение к серверу

```bash
ssh user@your-server.com
```

### 1.2 Обновление системы

```bash
sudo apt update
sudo apt upgrade -y
```

## 📥 Шаг 2: Загрузка проекта

### 2.1 Загрузите файлы проекта на сервер

Скопируйте все файлы проекта в директорию `/var/www/arxant-crm`:

```bash
# Создайте директорию
sudo mkdir -p /var/www/arxant-crm

# Загрузите файлы (через SCP, SFTP или git)
# Пример через SCP:
scp -r * user@your-server.com:/var/www/arxant-crm/
```

### 2.2 Убедитесь, что все файлы на месте

Проверьте наличие следующих файлов:
- `package.json`
- `install.sh`
- `backend/package.json`
- `backend/prisma/schema.prisma`
- `src/hooks/useServerStorage.ts` (новый файл!)

## 🔧 Шаг 3: Запуск установки

### 3.1 Перейдите в директорию проекта

```bash
cd /var/www/arxant-crm
```

### 3.2 Сделайте скрипт исполняемым

```bash
chmod +x install.sh
```

### 3.3 Запустите установку

```bash
sudo ./install.sh
```

### 3.4 Введите параметры

Скрипт запросит:
- **Доменное имя** (обязательно): например, `arxant-servis.ru`
- **Email для SSL** (опционально): для Let's Encrypt сертификата

Остальные параметры будут установлены автоматически:
- База данных: `arxant_crm`
- Пользователь БД: `arxant_user`
- Пароль БД: сгенерируется автоматически

## ⏳ Шаг 4: Ожидание завершения установки

Установка займет 5-15 минут в зависимости от скорости интернета.

Скрипт автоматически:
1. ✅ Обновит систему
2. ✅ Установит Node.js 20.x
3. ✅ Установит PostgreSQL
4. ✅ Создаст базу данных и пользователя
5. ✅ Установит Nginx
6. ✅ Настроит backend API
7. ✅ Выполнит миграции базы данных
8. ✅ Соберет frontend
9. ✅ Настроит SSL (если указан email)
10. ✅ Запустит все сервисы

## ✅ Шаг 5: Проверка установки

### 5.1 Проверка работы сайта

Откройте в браузере: `http://your-domain.com` или `https://your-domain.com`

### 5.2 Проверка backend API

```bash
curl http://localhost:3001/api/health
# Должен вернуть: {"status":"ok"}
```

### 5.3 Проверка базы данных

```bash
# Подключитесь к БД (пароль будет показан в конце установки)
sudo -u postgres psql -d arxant_crm -U arxant_user

# Проверьте таблицы
\dt

# Выйдите
\q
```

### 5.4 Проверка процессов

```bash
# Проверьте PM2 процессы
pm2 status

# Должен быть запущен: arxant-crm-backend
```

## 🔐 Шаг 6: Настройка безопасности (ВАЖНО!)

### 6.1 Отключите DISABLE_AUTH

После проверки работы системы:

```bash
nano /var/www/arxant-crm/backend/.env
```

Измените:
```
DISABLE_AUTH=false
```

Перезапустите backend:
```bash
pm2 restart arxant-crm-backend
```

### 6.2 Создайте первого администратора

**Способ 1: Через Prisma Studio (рекомендуется)**

```bash
cd /var/www/arxant-crm/backend
npx prisma studio
```

Откройте `http://localhost:5555` и создайте пользователя с ролью `ADMIN`.

**Способ 2: Через скрипт (автоматический)**

```bash
cd /var/www/arxant-crm/backend
node create-admin.js
```

Скрипт запросит данные для создания администратора.

**Способ 3: Через SQL**

```bash
PGPASSWORD='your-password' psql -h localhost -U arxant_user -d arxant_crm
```

```sql
INSERT INTO "User" (name, email, password, role, "isActive", "createdAt", "updatedAt")
VALUES ('Администратор', 'admin@arxant.ru', 'admin123', 'ADMIN', true, NOW(), NOW());
```

**Подробная инструкция:** См. файл `CREATE_ADMIN.md`

## 📝 Шаг 7: Сохранение паролей

**ВАЖНО**: Сохраните следующие данные:

1. **Пароль базы данных** - будет показан в конце установки
2. **JWT_SECRET** - находится в `/var/www/arxant-crm/backend/.env`
3. **Пароль администратора** - который вы создали

## 🔄 Шаг 8: Обновление проекта

Для обновления проекта используйте скрипт:

```bash
cd /var/www/arxant-crm
./update.sh
```

## 🐛 Устранение проблем

### Проблема: Сайт не открывается

**Решение:**
```bash
# Проверьте Nginx
sudo systemctl status nginx
sudo nginx -t

# Проверьте логи
sudo tail -f /var/log/nginx/arxant-crm-error.log
```

### Проблема: Backend не работает

**Решение:**
```bash
# Проверьте статус
pm2 status
pm2 logs arxant-crm-backend

# Перезапустите
pm2 restart arxant-crm-backend
```

### Проблема: База данных не подключается

**Решение:**
```bash
# Проверьте подключение
PGPASSWORD='your-password' psql -h localhost -U arxant_user -d arxant_crm

# Проверьте .env файл
cat /var/www/arxant-crm/backend/.env
```

### Проблема: Данные не синхронизируются

**Решение:**
1. Проверьте, что `VITE_API_URL` правильно настроен:
   ```bash
   cat /var/www/arxant-crm/.env.production
   ```

2. Проверьте доступность API:
   ```bash
   curl https://your-domain.com/api/health
   ```

3. Проверьте консоль браузера (F12) на наличие ошибок

## 📊 Архитектура системы

```
┌─────────────┐
│   Browser   │
│  (Frontend) │
└──────┬──────┘
       │
       │ HTTPS
       │
┌──────▼──────┐
│   Nginx     │
│  (Port 80)  │
└──────┬──────┘
       │
       ├─────────────┐
       │             │
┌──────▼──────┐ ┌───▼────────┐
│   Static    │ │   Backend   │
│   Files     │ │  (Port 3001)│
│  (dist/)    │ └──────┬──────┘
└─────────────┘        │
                       │
                ┌──────▼──────┐
                │ PostgreSQL  │
                │  (Port 5432)│
                └─────────────┘
```

## 🔑 Ключевые файлы

- `/var/www/arxant-crm/.env.production` - настройки frontend
- `/var/www/arxant-crm/backend/.env` - настройки backend
- `/var/www/arxant-crm/backend/prisma/schema.prisma` - схема БД
- `/var/www/arxant-crm/update.sh` - скрипт обновления
- `/var/www/arxant-crm/backup.sh` - скрипт бэкапа

## 📞 Поддержка

Если возникли проблемы:

1. Проверьте логи:
   - Backend: `pm2 logs arxant-crm-backend`
   - Nginx: `sudo tail -f /var/log/nginx/arxant-crm-error.log`
   - Браузер: Откройте консоль (F12)

2. Проверьте статус сервисов:
   ```bash
   sudo systemctl status nginx
   pm2 status
   sudo systemctl status postgresql
   ```

3. Проверьте конфигурацию:
   - `.env.production` - должен содержать правильный `VITE_API_URL`
   - `backend/.env` - должен содержать правильный `DATABASE_URL`

---

**Версия**: 3.0.0  
**Дата**: 2025-01-XX  
**Автор**: CRM Автосервис

