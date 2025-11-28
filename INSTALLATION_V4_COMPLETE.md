# 🚀 Полная инструкция по установке CRM Автосервис v4.0.0

## 📋 Содержание

1. [Обзор системы](#обзор-системы)
2. [Требования](#требования)
3. [Автоматическая установка](#автоматическая-установка)
4. [Ручная установка](#ручная-установка)
5. [Проверка установки](#проверка-установки)
6. [Устранение неполадок](#устранение-неполадок)

## 🎯 Обзор системы

### Версия 4.0.0 - Полная переработка

**Ключевые изменения:**
- ✅ **Полностью серверная архитектура** - ВСЕ данные хранятся ТОЛЬКО на сервере (PostgreSQL)
- ✅ **Все сущности имеют API endpoints** - suppliers, expenses, applications, notes, notifications, invoices, calculations, cash register
- ✅ **Улучшенная обработка ошибок** - валидация данных на всех уровнях
- ✅ **Надежная установка** - проверка всех зависимостей и правильная обработка миграций
- ✅ **Автоматическое создание администратора** - с безопасным паролем
- ✅ **Правильная обработка Node.js/npm** - поддержка nvm и других методов установки

### Архитектура

```
┌─────────────────┐
│   Frontend      │  React + TypeScript + Vite
│   (React App)   │  → Все данные через API
└────────┬────────┘
         │ HTTP/HTTPS
         ▼
┌─────────────────┐
│   Backend API   │  Node.js + Express + TypeScript
│   (REST API)    │  → JWT Authentication
└────────┬────────┘
         │ Prisma ORM
         ▼
┌─────────────────┐
│   PostgreSQL    │  Все данные на сервере
│   Database      │  → Нет localStorage для критических данных
└─────────────────┘
```

## 🔧 Требования

### Минимальные требования к серверу:
- **ОС**: Ubuntu 20.04, 22.04, 24.04
- **RAM**: 2 GB (рекомендуется 4 GB)
- **CPU**: 2 ядра (рекомендуется 4 ядра)
- **Диск**: 20 GB свободного места
- **Сеть**: Статический IP-адрес или доменное имя

### Программное обеспечение:
- Node.js 18+ и npm
- PostgreSQL 12+
- Nginx
- PM2 (менеджер процессов)
- Git (опционально)

## 🚀 Автоматическая установка

### Шаг 1: Подготовка сервера

Подключитесь к вашему VPS по SSH:

```bash
ssh root@your-server-ip
```

### Шаг 2: Загрузка проекта

```bash
# Создайте директорию для проекта
mkdir -p /var/www/arxant-crm
cd /var/www/arxant-crm

# Загрузите файлы проекта (через scp, sftp или git)
# Пример через scp с локального компьютера:
# scp -r /path/to/project/* root@your-server-ip:/var/www/arxant-crm/
```

### Шаг 3: Запуск автоматической установки

```bash
cd /var/www/arxant-crm
chmod +x install.sh
sudo ./install.sh
```

### Шаг 4: Следование инструкциям скрипта

Скрипт попросит вас ввести:

1. **Доменное имя** (например: `arxant-servis.ru`)
2. **Режим установки** (Production/Development)
3. **Настройки базы данных**:
   - Хост (по умолчанию: `localhost`)
   - Порт (по умолчанию: `5432`)
   - Имя базы данных (по умолчанию: `arxant_crm`)
   - Пользователь (по умолчанию: `arxant_user`)
   - Пароль (будет сгенерирован автоматически, если не указан)

### Шаг 5: Ожидание завершения

Скрипт автоматически:
- ✅ Обновит систему
- ✅ Установит Node.js, PostgreSQL, Nginx, PM2
- ✅ Создаст базу данных и пользователя
- ✅ Применит миграции Prisma
- ✅ Установит зависимости проекта
- ✅ Соберет frontend и backend
- ✅ Настроит Nginx
- ✅ Установит SSL сертификат (Let's Encrypt)
- ✅ Запустит приложение через PM2
- ✅ Создаст администратора

### Шаг 6: Получение данных для входа

После завершения установки скрипт выведет:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Данные для входа в систему:
Email:    admin@arxant.ru
Пароль:   [сгенерированный пароль]
Имя:      Администратор
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**ВАЖНО:** Сохраните эти данные! Они также будут записаны в файл:
```bash
cat /var/www/arxant-crm/backend/admin-credentials.txt
```

## 📝 Ручная установка

Если автоматический скрипт не подходит, выполните установку вручную:

### 1. Обновление системы

```bash
sudo apt-get update
sudo apt-get upgrade -y
sudo apt-get install -y curl wget git build-essential
```

### 2. Установка Node.js

```bash
# Метод 1: Через NodeSource (рекомендуется)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Метод 2: Через nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20

# Проверка
node -v  # Должно быть v20.x.x
npm -v
```

### 3. Установка PostgreSQL

```bash
sudo apt-get install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### 4. Создание базы данных

```bash
sudo -u postgres psql << EOF
CREATE USER arxant_user WITH PASSWORD 'your_secure_password';
CREATE DATABASE arxant_crm OWNER arxant_user;
GRANT ALL PRIVILEGES ON DATABASE arxant_crm TO arxant_user;
\q
EOF
```

### 5. Установка Nginx

```bash
sudo apt-get install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 6. Установка PM2

```bash
sudo npm install -g pm2
pm2 startup systemd -u $USER --hp $HOME
```

### 7. Настройка проекта

```bash
cd /var/www/arxant-crm

# Backend
cd backend
npm install
cp .env.example .env
# Отредактируйте .env файл:
nano .env
```

В `.env` укажите:
```env
DATABASE_URL="postgresql://arxant_user:your_secure_password@localhost:5432/arxant_crm"
PORT=3001
JWT_SECRET="your_jwt_secret_key_here"
```

```bash
# Применение миграций
npx prisma migrate deploy
npx prisma generate

# Сборка backend
npm run build

# Frontend
cd ..
npm install
cp .env.example .env
# Отредактируйте .env файл:
nano .env
```

В `.env` укажите:
```env
VITE_API_URL="http://your-domain.com/api"
```

```bash
# Сборка frontend
npm run build
```

### 8. Настройка Nginx

Создайте файл `/etc/nginx/sites-available/arxant-crm`:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /var/www/arxant-crm/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Активируйте конфигурацию:

```bash
sudo ln -s /etc/nginx/sites-available/arxant-crm /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 9. Установка SSL (Let's Encrypt)

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

### 10. Запуск приложения

```bash
cd /var/www/arxant-crm/backend
pm2 start npm --name "arxant-crm-backend" -- start
pm2 save
```

### 11. Создание администратора

```bash
cd /var/www/arxant-crm/backend
node create-initial-admin.js
```

## ✅ Проверка установки

### Проверка работы сервисов

```bash
# PostgreSQL
sudo systemctl status postgresql

# Nginx
sudo systemctl status nginx

# PM2
pm2 status
pm2 logs arxant-crm-backend
```

### Проверка API

```bash
# Health check
curl http://localhost:3001/health

# Должен вернуть: {"status":"ok","timestamp":"..."}
```

### Проверка веб-интерфейса

Откройте в браузере: `https://your-domain.com`

## 🔧 Устранение неполадок

### Проблема: `npm: command not found`

**Решение:**
```bash
# Если Node.js установлен через nvm:
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
nvm use 20

# Или установите npm через apt:
sudo apt-get install -y npm
```

### Проблема: Ошибка подключения к базе данных

**Решение:**
```bash
# Проверьте, запущен ли PostgreSQL:
sudo systemctl status postgresql

# Проверьте подключение:
psql -h localhost -U arxant_user -d arxant_crm

# Проверьте .env файл:
cat /var/www/arxant-crm/backend/.env
```

### Проблема: Миграции не применяются

**Решение:**
```bash
cd /var/www/arxant-crm/backend

# Попробуйте db push:
npx prisma db push

# Или создайте миграцию вручную:
npx prisma migrate dev --name init
```

### Проблема: Backend не запускается

**Решение:**
```bash
# Проверьте логи:
pm2 logs arxant-crm-backend

# Перезапустите:
pm2 restart arxant-crm-backend

# Проверьте порт:
netstat -tulpn | grep 3001
```

### Проблема: Frontend не загружается

**Решение:**
```bash
# Проверьте Nginx:
sudo nginx -t
sudo systemctl status nginx

# Проверьте права доступа:
sudo chown -R www-data:www-data /var/www/arxant-crm/dist

# Проверьте конфигурацию Nginx:
cat /etc/nginx/sites-available/arxant-crm
```

## 📞 Поддержка

Если у вас возникли проблемы, проверьте:

1. Логи PM2: `pm2 logs arxant-crm-backend`
2. Логи Nginx: `sudo tail -f /var/log/nginx/error.log`
3. Логи PostgreSQL: `sudo tail -f /var/log/postgresql/postgresql-*.log`

## 🎉 Готово!

После успешной установки вы можете:

- Войти в систему с данными администратора
- Начать работу с CRM
- Все данные будут автоматически синхронизироваться между устройствами
- Все данные хранятся на сервере в PostgreSQL

---

**Версия документа:** 4.0.0  
**Дата обновления:** 2025-01-XX

