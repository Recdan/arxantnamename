# 🚀 Полная инструкция по установке CRM Автосервис v3.1.0

## 📋 Обзор

Это полная инструкция по установке CRM системы с нуля на VPS сервер. Версия 3.1.0 включает:
- ✅ Полностью серверная архитектура (все данные на PostgreSQL)
- ✅ API авторизация с JWT токенами
- ✅ Хеширование паролей через bcrypt
- ✅ Обновление данных без перезагрузки страницы
- ✅ Автоматическое создание администратора

## 🎯 Требования

- **ОС**: Ubuntu 20.04, 22.04 или 24.04
- **RAM**: Минимум 2GB (рекомендуется 4GB)
- **Диск**: Минимум 10GB свободного места
- **Доменное имя**: Для production (можно использовать IP для тестирования)
- **Права**: root или sudo доступ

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

### 2.1 Создайте директорию проекта

```bash
sudo mkdir -p /var/www/arxant-crm
sudo chown $USER:$USER /var/www/arxant-crm
```

### 2.2 Загрузите файлы проекта

**Вариант A: Через SCP (с локального компьютера)**

```bash
# С вашего локального компьютера
scp -r * user@your-server.com:/var/www/arxant-crm/
```

**Вариант B: Через Git**

```bash
cd /var/www/arxant-crm
git clone <your-repo-url> .
```

**Вариант C: Через SFTP**

Используйте любой SFTP клиент (FileZilla, WinSCP и т.д.)

### 2.3 Проверьте наличие файлов

Убедитесь, что присутствуют следующие файлы:

```
/var/www/arxant-crm/
├── package.json
├── install.sh
├── backend/
│   ├── package.json
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── AuthController.ts
│   │   │   ├── UserController.ts
│   │   │   └── ...
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   └── ...
│   │   └── index.ts
│   ├── fix-database-types.sql
│   ├── create-initial-admin.js
│   └── create-admin.js
└── src/
    ├── services/
    │   └── ApiService.ts
    └── hooks/
        └── useServerStorage.ts
```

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

1. **Доменное имя** (обязательно):
   ```
   Введите доменное имя (например: arxant-servis.ru): your-domain.com
   ```

2. **Email для SSL** (опционально):
   ```
   Введите email для Let's Encrypt SSL (или нажмите Enter для пропуска): your@email.com
   ```

**Остальные параметры устанавливаются автоматически:**
- База данных: `arxant_crm`
- Пользователь БД: `arxant_user`
- Пароль БД: генерируется автоматически
- JWT Secret: генерируется автоматически

## ⏳ Шаг 4: Ожидание завершения

Установка займет **10-20 минут** в зависимости от скорости интернета.

### Что происходит во время установки:

1. ✅ Обновление системы
2. ✅ Установка Node.js 20.x
3. ✅ Установка PostgreSQL
4. ✅ Создание базы данных и пользователя
5. ✅ Установка Nginx
6. ✅ Установка зависимостей frontend
7. ✅ Установка зависимостей backend (включая bcryptjs)
8. ✅ Создание схемы базы данных (все таблицы и типы)
9. ✅ **Автоматическое создание администратора**
10. ✅ Сборка frontend
11. ✅ Сборка backend
12. ✅ Настройка Nginx
13. ✅ Установка SSL (если указан email)
14. ✅ Запуск всех сервисов

## ✅ Шаг 5: Получение данных для входа

В конце установки скрипт покажет:

```
════════════════════════════════════════════════════════════
   ДАННЫЕ ДЛЯ ВХОДА АДМИНИСТРАТОРА
════════════════════════════════════════════════════════════
   Email:    admin@arxant.ru
   Пароль:   [автоматически сгенерированный пароль]
   Имя:      Администратор
════════════════════════════════════════════════════════════
⚠️  ВАЖНО: Сохраните эти данные в безопасном месте!
⚠️  После первого входа рекомендуется изменить пароль
```

**Сохраните эти данные!** Они понадобятся для входа в систему.

Данные также сохраняются в файл: `/var/www/arxant-crm/ADMIN_CREDENTIALS.txt`

## 🔐 Шаг 6: Первый вход

### 6.1 Откройте сайт

Откройте в браузере:
- `http://your-domain.com` (если SSL не установлен)
- `https://your-domain.com` (если SSL установлен)

### 6.2 Войдите в систему

1. Нажмите кнопку **"CRM"** или **"Войти"**
2. Введите данные администратора:
   - **Email**: `admin@arxant.ru` (или тот, что был показан)
   - **Пароль**: пароль из установки

### 6.3 Измените пароль (рекомендуется)

После первого входа:
1. Перейдите в настройки профиля
2. Измените пароль на более безопасный

## 🔍 Шаг 7: Проверка установки

### 7.1 Проверка работы сайта

```bash
curl -I http://your-domain.com
# Должен вернуть: HTTP/1.1 200 OK
```

### 7.2 Проверка Backend API

```bash
curl http://localhost:3001/api/health
# Должен вернуть: {"status":"ok"}
```

Или через домен:

```bash
curl https://your-domain.com/api/health
```

### 7.3 Проверка авторизации

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@arxant.ru","password":"your-password"}'
```

Должен вернуть JWT токен и данные пользователя.

### 7.4 Проверка базы данных

```bash
# Подключитесь к БД (пароль будет показан в конце установки)
PGPASSWORD='your-password' psql -h localhost -U arxant_user -d arxant_crm

# Проверьте таблицы
\dt

# Должны быть таблицы:
# - User
# - Vehicle
# - Service
# - WorkOrder
# - InventoryItem
# - и другие...

# Проверьте администратора
SELECT id, name, email, role FROM "User" WHERE role = 'ADMIN';

# Выйдите
\q
```

### 7.5 Проверка процессов

```bash
# Проверьте PM2 процессы
pm2 status

# Должен быть запущен: arxant-crm-backend

# Проверьте логи
pm2 logs arxant-crm-backend --lines 50
```

### 7.6 Проверка Nginx

```bash
# Проверьте статус
sudo systemctl status nginx

# Проверьте конфигурацию
sudo nginx -t

# Проверьте логи
sudo tail -f /var/log/nginx/arxant-crm-error.log
```

## 🔐 Шаг 8: Настройка безопасности

### 8.1 Отключите DISABLE_AUTH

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

### 8.2 Настройка Firewall

```bash
# Проверьте правила firewall
sudo ufw status

# Должны быть открыты:
# - 22/tcp (SSH)
# - 80/tcp (HTTP)
# - 443/tcp (HTTPS)
```

## 📊 Архитектура системы

```
┌─────────────┐
│   Browser   │
│  (Frontend) │
└──────┬──────┘
       │
       │ HTTPS/HTTP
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

## 🔑 Ключевые файлы и директории

- `/var/www/arxant-crm/` - Корневая директория проекта
- `/var/www/arxant-crm/.env.production` - Настройки frontend
- `/var/www/arxant-crm/backend/.env` - Настройки backend (пароли БД, JWT секрет)
- `/var/www/arxant-crm/backend/prisma/schema.prisma` - Схема базы данных
- `/var/www/arxant-crm/ADMIN_CREDENTIALS.txt` - Данные администратора
- `/var/www/arxant-crm/update.sh` - Скрипт обновления
- `/var/www/arxant-crm/backup.sh` - Скрипт бэкапа
- `/etc/nginx/sites-available/arxant-crm` - Конфигурация Nginx

## 🔄 Обновление системы

Для обновления проекта:

```bash
cd /var/www/arxant-crm
./update.sh
```

## 💾 Создание бэкапа

Для создания бэкапа:

```bash
cd /var/www/arxant-crm
./backup.sh
```

Бэкапы сохраняются в `/var/backups/arxant-crm/`

## 🐛 Устранение проблем

### Проблема: Сайт не открывается

**Решение:**
```bash
# Проверьте Nginx
sudo systemctl status nginx
sudo nginx -t

# Проверьте логи
sudo tail -f /var/log/nginx/arxant-crm-error.log

# Перезапустите Nginx
sudo systemctl restart nginx
```

### Проблема: Backend не работает

**Решение:**
```bash
# Проверьте статус
pm2 status
pm2 logs arxant-crm-backend

# Перезапустите
pm2 restart arxant-crm-backend

# Если не запускается, проверьте логи
pm2 logs arxant-crm-backend --lines 100
```

### Проблема: База данных не подключается

**Решение:**
```bash
# Проверьте подключение
PGPASSWORD='your-password' psql -h localhost -U arxant_user -d arxant_crm

# Проверьте .env файл
cat /var/www/arxant-crm/backend/.env

# Проверьте статус PostgreSQL
sudo systemctl status postgresql
```

### Проблема: Авторизация не работает

**Решение:**
```bash
# Проверьте, что bcryptjs установлен
cd /var/www/arxant-crm/backend
npm list bcryptjs

# Если нет, установите
npm install bcryptjs @types/bcryptjs

# Пересоберите backend
npm run build
pm2 restart arxant-crm-backend

# Проверьте API авторизации
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@arxant.ru","password":"your-password"}'
```

### Проблема: Регистрация не работает

**Решение:**
1. Проверьте, что используется `apiService.register()` (не `createUser`)
2. Проверьте логи backend: `pm2 logs arxant-crm-backend`
3. Проверьте консоль браузера (F12 → Console)
4. Убедитесь, что API доступен: `curl http://localhost:3001/api/health`

### Проблема: Данные не синхронизируются

**Решение:**
1. Проверьте `VITE_API_URL` в `.env.production`:
   ```bash
   cat /var/www/arxant-crm/.env.production
   # Должно быть: VITE_API_URL=https://your-domain.com/api
   ```

2. Проверьте доступность API:
   ```bash
   curl https://your-domain.com/api/health
   ```

3. Пересоберите frontend:
   ```bash
   cd /var/www/arxant-crm
   npm run build
   sudo systemctl reload nginx
   ```

## 📝 Просмотр администраторов

Для просмотра всех администраторов в системе:

```bash
cd /var/www/arxant-crm/backend
node list-admins.js
```

Скрипт покажет всех администраторов с их email и паролями.

## 🔒 Безопасность

### Рекомендации:

1. **Измените пароль администратора** после первого входа
2. **Установите `DISABLE_AUTH=false`** в production
3. **Используйте сложные пароли** (минимум 12 символов)
4. **Регулярно обновляйте систему**: `sudo apt update && sudo apt upgrade`
5. **Настройте регулярные бэкапы**: добавьте `backup.sh` в cron
6. **Ограничьте доступ к SSH**: настройте firewall

## 📋 Чек-лист после установки

- [ ] Сайт открывается в браузере
- [ ] Backend API отвечает (`/api/health`)
- [ ] Авторизация работает (`/api/auth/login`)
- [ ] Вход администратора работает
- [ ] Регистрация новых пользователей работает
- [ ] База данных содержит таблицы
- [ ] SSL сертификат установлен (если указан email)
- [ ] Пароль администратора изменен
- [ ] `DISABLE_AUTH=false` установлен
- [ ] Бэкапы настроены
- [ ] Данные обновляются без перезагрузки страницы

## 🆕 Новые возможности v3.1.0

1. **API авторизация:**
   - JWT токены для безопасной авторизации
   - Хеширование паролей через bcrypt
   - Автоматическое сохранение токена в localStorage

2. **Без перезагрузки страницы:**
   - Все обновления данных происходят через React state
   - Автоматическая синхронизация через useServerStorage
   - Плавная работа без мигания страницы

3. **Полностью серверная регистрация:**
   - Регистрация только через API
   - Нет локального fallback
   - Все пользователи сохраняются в PostgreSQL

---

**Версия**: 3.1.0  
**Дата**: 2025-01-XX  
**Автор**: CRM Автосервис

**Удачной установки! 🚀**

