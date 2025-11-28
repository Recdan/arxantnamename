# 🚀 Полная инструкция по установке CRM Автосервис v4.1.0

## 📋 Содержание

1. [Обзор системы](#обзор-системы)
2. [Требования](#требования)
3. [Автоматическая установка](#автоматическая-установка)
4. [Ручная установка](#ручная-установка)
5. [Проверка установки](#проверка-установки)
6. [Устранение неполадок](#устранение-неполадок)
7. [Новые возможности v4.1.0](#новые-возможности-v410)

## 🎯 Обзор системы

### Версия 4.1.0 - Система управления отзывами

**Новые возможности:**
- ✅ **Система управления отзывами** - полный CRUD через CRM
- ✅ **API endpoints для отзывов** - `/api/reviews` с поддержкой публичных и административных запросов
- ✅ **Управление публикацией** - возможность скрывать/публиковать отзывы на сайте
- ✅ **Автоматическая загрузка** - опубликованные отзывы автоматически отображаются на публичном сайте
- ✅ **Фильтрация отзывов** - в CRM можно фильтровать по статусу публикации

### Версия 4.0.0 - Полная переработка

**Ключевые изменения:**
- ✅ **Полностью серверная архитектура** - ВСЕ данные хранятся ТОЛЬКО на сервере (PostgreSQL)
- ✅ **Все сущности имеют API endpoints** - suppliers, expenses, applications, notes, notifications, invoices, calculations, cash register, **reviews**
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
│                 │  → Reviews API (/api/reviews)
└────────┬────────┘
         │ Prisma ORM
         ▼
┌─────────────────┐
│   PostgreSQL    │  Все данные на сервере
│   Database      │  → Нет localStorage для критических данных
│                 │  → Модель Review для отзывов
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
   - Пользователь базы данных (по умолчанию: `arxant_user`)
   - Пароль базы данных (будет создан автоматически, если не существует)

### Шаг 5: Ожидание завершения установки

Скрипт автоматически:
- ✅ Обновит систему
- ✅ Установит все необходимые пакеты (Node.js, PostgreSQL, Nginx, PM2)
- ✅ Настроит базу данных PostgreSQL
- ✅ Применит миграции Prisma (включая модель Review)
- ✅ Установит зависимости проекта
- ✅ Соберет frontend и backend
- ✅ Настроит Nginx
- ✅ Установит SSL сертификат (Let's Encrypt)
- ✅ Создаст администратора
- ✅ Запустит сервисы через PM2

### Шаг 6: Получение данных для входа

После завершения установки скрипт выведет:
- **Email администратора**: `admin@arxant.local`
- **Пароль администратора**: (случайно сгенерированный пароль)
- **URL сайта**: `https://your-domain.com`
- **URL CRM**: `https://your-domain.com/crm`

**ВАЖНО**: Сохраните эти данные в безопасном месте!

## 📝 Ручная установка

Если автоматическая установка не подходит, выполните шаги вручную:

### 1. Обновление системы

```bash
apt-get update -y
apt-get upgrade -y
```

### 2. Установка Node.js

```bash
# Через NodeSource (рекомендуется)
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# Или через nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
nvm install 18
nvm use 18
```

### 3. Установка PostgreSQL

```bash
apt-get install -y postgresql postgresql-contrib
systemctl start postgresql
systemctl enable postgresql
```

### 4. Настройка базы данных

```bash
sudo -u postgres psql <<EOF
CREATE DATABASE arxant_crm;
CREATE USER arxant_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE arxant_crm TO arxant_user;
\c arxant_crm
GRANT ALL ON SCHEMA public TO arxant_user;
\q
EOF
```

### 5. Установка Nginx

```bash
apt-get install -y nginx
systemctl start nginx
systemctl enable nginx
```

### 6. Установка PM2

```bash
npm install -g pm2
```

### 7. Настройка проекта

```bash
cd /var/www/arxant-crm

# Установка зависимостей
npm install
cd backend
npm install

# Создание .env файла для backend
cat > .env <<EOF
DATABASE_URL=postgresql://arxant_user:your_secure_password@localhost:5432/arxant_crm
JWT_SECRET=your_jwt_secret_key_here
PORT=3001
NODE_ENV=production
EOF

# Применение миграций Prisma
npx prisma migrate deploy
npx prisma generate

# Создание .env.production для frontend
cd ..
cat > .env.production <<EOF
VITE_API_URL=https://your-domain.com/api
EOF

# Сборка проекта
npm run build
cd backend
npm run build
```

### 8. Настройка Nginx

```bash
cat > /etc/nginx/sites-available/arxant-crm <<EOF
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        root /var/www/arxant-crm/dist;
        try_files \$uri \$uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

ln -s /etc/nginx/sites-available/arxant-crm /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx
```

### 9. Установка SSL (Let's Encrypt)

```bash
apt-get install -y certbot python3-certbot-nginx
certbot --nginx -d your-domain.com
```

### 10. Запуск сервисов через PM2

```bash
cd /var/www/arxant-crm/backend
pm2 start npm --name "arxant-crm-backend" -- start
pm2 save
pm2 startup
```

### 11. Создание администратора

```bash
cd /var/www/arxant-crm/backend
node create-initial-admin.js
```

## ✅ Проверка установки

### Проверка работы сервисов

```bash
# Проверка PM2
pm2 list
pm2 logs arxant-crm-backend

# Проверка Nginx
systemctl status nginx

# Проверка PostgreSQL
systemctl status postgresql

# Проверка базы данных
sudo -u postgres psql -d arxant_crm -c "\dt"
```

### Проверка API

```bash
# Health check
curl http://localhost:3001/health

# Проверка отзывов (публичный endpoint)
curl http://localhost:3001/api/reviews/published
```

### Проверка сайта

1. Откройте в браузере: `https://your-domain.com`
2. Проверьте раздел "Отзывы" - должны отображаться опубликованные отзывы
3. Войдите в CRM: `https://your-domain.com/crm`
4. Проверьте вкладку "Отзывы" в CRM

## 🔧 Устранение неполадок

### Проблема: База данных не создается

```bash
# Проверьте логи PostgreSQL
sudo tail -f /var/log/postgresql/postgresql-*.log

# Проверьте подключение
sudo -u postgres psql -c "\l"
```

### Проблема: Миграции Prisma не применяются

```bash
cd /var/www/arxant-crm/backend

# Принудительное применение миграций
npx prisma migrate reset --force
npx prisma migrate deploy
npx prisma generate
```

### Проблема: Backend не запускается

```bash
# Проверьте логи PM2
pm2 logs arxant-crm-backend --lines 100

# Проверьте .env файл
cat backend/.env

# Перезапустите backend
pm2 restart arxant-crm-backend
```

### Проблема: Отзывы не отображаются на сайте

1. Проверьте, что отзывы опубликованы в CRM (статус "Опубликован")
2. Проверьте API: `curl http://localhost:3001/api/reviews/published`
3. Проверьте консоль браузера на наличие ошибок
4. Убедитесь, что `VITE_API_URL` правильно настроен в `.env.production`

### Проблема: SSL сертификат не устанавливается

```bash
# Проверьте DNS записи
dig your-domain.com

# Проверьте доступность порта 80
netstat -tuln | grep :80

# Попробуйте установить вручную
certbot --nginx -d your-domain.com --dry-run
```

## 🆕 Новые возможности v4.1.0

### Система управления отзывами

#### В CRM системе:

1. **Добавление отзыва**:
   - Перейдите в раздел "Отзывы"
   - Нажмите "Добавить отзыв"
   - Заполните форму:
     - Имя клиента
     - Рейтинг (1-5 звезд)
     - Текст отзыва
     - Дата
     - Услуга (опционально)
     - Статус публикации

2. **Редактирование отзыва**:
   - Найдите отзыв в таблице
   - Нажмите иконку редактирования
   - Внесите изменения
   - Сохраните

3. **Удаление отзыва**:
   - Найдите отзыв в таблице
   - Нажмите иконку удаления
   - Подтвердите удаление

4. **Управление публикацией**:
   - Найдите отзыв в таблице
   - Нажмите на статус ("Опубликован"/"Скрыт")
   - Статус изменится автоматически

5. **Фильтрация отзывов**:
   - Используйте кнопки фильтрации:
     - "Все" - показать все отзывы
     - "Опубликованные" - только опубликованные
     - "Неопубликованные" - только скрытые

#### На публичном сайте:

- Опубликованные отзывы автоматически отображаются в разделе "Отзывы"
- Отзывы загружаются из базы данных через API
- При отсутствии подключения к API используются fallback данные

### API Endpoints для отзывов

#### Публичные (без аутентификации):
- `GET /api/reviews/published` - получить все опубликованные отзывы

#### Административные (требуют аутентификации):
- `GET /api/reviews` - получить все отзывы
- `GET /api/reviews/:id` - получить отзыв по ID
- `POST /api/reviews` - создать новый отзыв
- `PUT /api/reviews/:id` - обновить отзыв
- `DELETE /api/reviews/:id` - удалить отзыв

### Модель базы данных Review

```prisma
model Review {
  id          Int      @id @default(autoincrement())
  name        String
  rating      Int      @default(5) // Рейтинг от 1 до 5
  text        String
  date        String   // Дата в формате строки
  service     String?  // Услуга (опционально)
  isPublished Boolean  @default(true) // Опубликован ли отзыв
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([isPublished])
  @@index([createdAt])
}
```

## 📞 Поддержка

Если у вас возникли проблемы:

1. Проверьте логи: `pm2 logs arxant-crm-backend`
2. Проверьте статус сервисов: `pm2 list`
3. Проверьте базу данных: `sudo -u postgres psql -d arxant_crm`
4. Проверьте Nginx: `nginx -t && systemctl status nginx`

## 📝 Примечания

- Все данные хранятся исключительно на сервере в PostgreSQL
- Отзывы синхронизируются между устройствами автоматически
- Для работы отзывов на сайте необходимо, чтобы они были опубликованы в CRM
- API для отзывов требует JWT токен для административных операций
- Публичный endpoint `/api/reviews/published` доступен без аутентификации

---

**Версия документа**: 4.1.0  
**Дата обновления**: 2025-01-XX

