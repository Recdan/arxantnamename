# 🚀 Полная инструкция по установке CRM на VPS

## 📋 Общая информация

**Проект:** CRM Автосервис АРХАНТ  
**Версия:** 3.1.0  
**База данных:** PostgreSQL (не MySQL!)  
**Backend:** Node.js + Express.js + TypeScript  
**Frontend:** React + TypeScript + Vite  
**Веб-сервер:** Nginx  
**Процесс-менеджер:** PM2  

---

## ⚠️ ВАЖНО: Технологический стек

**НЕ используйте MySQL или Python!** Проект использует:
- ✅ **PostgreSQL** (база данных)
- ✅ **Node.js** (не Python!)
- ✅ **TypeScript** (не JavaScript)

---

## 📦 Подготовка сервера

### 1. Подключение к серверу

```bash
ssh root@your-server-ip
```

### 2. Обновление системы

```bash
apt-get update -y
apt-get upgrade -y
```

---

## 🚀 Автоматическая установка (рекомендуется)

### Шаг 1: Загрузка скрипта установки

```bash
# Создайте директорию для проекта
mkdir -p /var/www
cd /var/www

# Загрузите файлы проекта (через SCP с вашего компьютера)
# Или клонируйте из репозитория, если есть
```

### Шаг 2: Запуск скрипта установки

```bash
cd /var/  # или ваша директория проекта
chmod +x install.sh
sudo ./install.sh
```

Скрипт автоматически:
- ✅ Установит все необходимые пакеты (Node.js, PostgreSQL, Nginx, PM2)
- ✅ Создаст базу данных PostgreSQL
- ✅ Настроит переменные окружения
- ✅ Применит миграции Prisma
- ✅ Соберет frontend и backend
- ✅ Настроит Nginx
- ✅ Создаст администратора
- ✅ Настроит автозапуск через PM2

### Шаг 3: Получение данных для входа

После установки скрипт выведет:
- Email администратора
- Пароль администратора
- URL сайта

**Сохраните эти данные!**

---

## 🔧 Ручная установка (если нужна)

### Шаг 1: Установка Node.js

```bash
# Установка Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# Проверка
node --version  # Должно быть v20.x.x
npm --version
```

### Шаг 2: Установка PostgreSQL

```bash
# Установка PostgreSQL
apt-get install -y postgresql postgresql-contrib

# Запуск службы
systemctl start postgresql
systemctl enable postgresql

# Проверка
sudo -u postgres psql -c "SELECT version();"
```

### Шаг 3: Создание базы данных

```bash
# Переключение на пользователя postgres
sudo -u postgres psql

# В консоли PostgreSQL:
CREATE DATABASE arxant_crm;
CREATE USER arxant_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE arxant_crm TO arxant_user;
\q
```

### Шаг 4: Установка Nginx

```bash
apt-get install -y nginx
systemctl start nginx
systemctl enable nginx
```

### Шаг 5: Установка PM2

```bash
npm install -g pm2
```

### Шаг 6: Копирование файлов проекта

```bash
# С вашего компьютера (SCP)
scp -r /path/to/project root@your-server-ip:/var/www/arxant-crm

# Или через Git
cd /var/www
git clone your-repo-url arxant-crm
cd arxant-crm
```

### Шаг 7: Настройка Backend

```bash
cd /var/www/arxant-crm/backend

# Установка зависимостей
npm install

# Создание .env файла
cat > .env << EOF
DATABASE_URL="postgresql://arxant_user:your_secure_password@localhost:5432/arxant_crm?schema=public"
PORT=3001
JWT_SECRET="your-secret-key-change-this"
DISABLE_AUTH=false
NODE_ENV=production
EOF

# Применение миграций
npx prisma migrate deploy
npx prisma generate

# Создание администратора
node create-initial-admin.js
```

### Шаг 8: Настройка Frontend

```bash
cd /var/www/arxant-crm

# Установка зависимостей
npm install

# Создание .env файла
cat > .env << EOF
VITE_API_URL=http://your-server-ip:3001/api
EOF

# Сборка
npm run build
```

### Шаг 9: Настройка Nginx

```bash
cat > /etc/nginx/sites-available/arxant-crm << 'EOF'
server {
    listen 80;
    server_name your-domain.com;

    root /var/www/arxant-crm/dist;
    index index.html;

    # Frontend
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:3001/health;
    }
}
EOF

# Активация конфигурации
ln -s /etc/nginx/sites-available/arxant-crm /etc/nginx/sites-enabled/
rm /etc/nginx/sites-enabled/default

# Проверка конфигурации
nginx -t

# Перезагрузка Nginx
systemctl reload nginx
```

### Шаг 10: Запуск Backend через PM2

```bash
cd /var/www/arxant-crm/backend

# Запуск
pm2 start npm --name "arxant-backend" -- run start

# Сохранение конфигурации PM2
pm2 save
pm2 startup
```

### Шаг 11: Настройка автозапуска

PM2 уже настроен на автозапуск через `pm2 startup`. Проверьте:

```bash
pm2 list
pm2 logs arxant-backend
```

---

## 🔒 Настройка SSL (Let's Encrypt)

Let's Encrypt - это бесплатный и автоматически обновляемый SSL сертификат. Это рекомендуемый вариант для production.

### Установка Certbot

```bash
apt-get install -y certbot python3-certbot-nginx
```

### Получение сертификата

```bash
certbot --nginx -d your-domain.com
```

Certbot автоматически:
- Получит SSL сертификат от Let's Encrypt
- Обновит конфигурацию Nginx
- Настроит автоматическое обновление сертификата

### Автоматическое обновление

Certbot автоматически настроит обновление сертификата. Проверьте:

```bash
systemctl status certbot.timer
```

### ⚠️ Проблема: Лимит Let's Encrypt

Если вы получили ошибку:
```
too many certificates (5) already issued for this exact set of identifiers in the last 168h0m0s
```

**Это означает:** Let's Encrypt имеет ограничение - максимум 5 сертификатов для одного домена за 7 дней.

**Решения:**
1. **Подождать** - лимит сбросится через 7 дней (рекомендуется)
2. **Использовать существующий сертификат** - `certbot certificates`
3. **Работать без SSL** - приложение будет работать по HTTP (можно установить позже)
4. **Использовать другой SSL провайдер** - Cloudflare, ZeroSSL или платный сертификат

📋 **Подробная инструкция:** См. `SSL_RATE_LIMIT_FIX.md`

### Обновление VITE_API_URL после SSL

После установки SSL обновите `.env` файл:

```bash
cd /var/www/arxant-crm
sed -i 's|http://|https://|g' .env
npm run build
systemctl reload nginx
```

---

## ✅ Проверка работы

### 1. Проверка Backend

```bash
# Проверка через curl
curl http://localhost:3001/health

# Должен вернуть:
# {"status":"ok","timestamp":"..."}
```

### 2. Проверка Frontend

Откройте в браузере: `http://your-domain.com`

### 3. Проверка базы данных

```bash
sudo -u postgres psql -d arxant_crm -c "\dt"
```

Должны быть таблицы: User, WorkOrder, Vehicle, InventoryItem, Service, и т.д.

### 4. Проверка PM2

```bash
pm2 list
pm2 logs arxant-backend
```

---

## 🔧 Управление приложением

### Остановка Backend

```bash
pm2 stop arxant-backend
```

### Запуск Backend

```bash
pm2 start arxant-backend
```

### Перезапуск Backend

```bash
pm2 restart arxant-backend
```

### Просмотр логов

```bash
pm2 logs arxant-backend
```

### Перезапуск после изменений

```bash
cd /var/www/arxant-crm/backend
npm run build
pm2 restart arxant-backend

cd /var/www/arxant-crm
npm run build
systemctl reload nginx
```

---

## 🗄️ Управление базой данных

### Подключение к PostgreSQL

```bash
sudo -u postgres psql -d arxant_crm
```

### Просмотр таблиц

```sql
\dt
```

### Просмотр пользователей

```sql
SELECT id, name, email, role FROM "User";
```

### Создание администратора вручную

```bash
cd /var/www/arxant-crm/backend
node create-admin.js
```

### Список администраторов

```bash
cd /var/www/arxant-crm/backend
node list-admins.js
```

---

## 🔄 Обновление приложения

### 1. Остановка Backend

```bash
pm2 stop arxant-backend
```

### 2. Обновление кода

```bash
cd /var/www/arxant-crm
git pull  # или загрузите новые файлы

# Backend
cd backend
npm install
npx prisma migrate deploy
npx prisma generate
npm run build

# Frontend
cd ..
npm install
npm run build
```

### 3. Запуск Backend

```bash
pm2 start arxant-backend
```

### 4. Перезагрузка Nginx

```bash
systemctl reload nginx
```

---

## 🐛 Решение проблем

### Проблема: Backend не запускается

```bash
# Проверьте логи
pm2 logs arxant-backend

# Проверьте .env файл
cat /var/www/arxant-crm/backend/.env

# Проверьте подключение к БД
cd /var/www/arxant-crm/backend
npx prisma db pull
```

### Проблема: База данных не создается

```bash
# Проверьте PostgreSQL
sudo systemctl status postgresql

# Проверьте подключение
sudo -u postgres psql -c "SELECT version();"

# Создайте БД вручную
sudo -u postgres psql
CREATE DATABASE arxant_crm;
\q
```

### Проблема: Nginx не работает

```bash
# Проверьте конфигурацию
nginx -t

# Проверьте логи
tail -f /var/log/nginx/error.log

# Перезапустите
systemctl restart nginx
```

### Проблема: Миграции не применяются

```bash
cd /var/www/arxant-crm/backend

# Примените миграции вручную
npx prisma migrate deploy

# Или используйте db push (если migrate не работает)
npx prisma db push --accept-data-loss

# Перегенерируйте Prisma Client
npx prisma generate
```

---

## 📊 Мониторинг

### PM2 Monitoring

```bash
pm2 monit
```

### Логи Nginx

```bash
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### Логи PostgreSQL

```bash
tail -f /var/log/postgresql/postgresql-*.log
```

---

## 🔐 Безопасность

### 1. Настройка Firewall

```bash
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

### 2. Изменение пароля БД

```bash
sudo -u postgres psql
ALTER USER arxant_user WITH PASSWORD 'new_secure_password';
\q

# Обновите .env
cd /var/www/arxant-crm/backend
sed -i 's|password@|new_secure_password@|g' .env
pm2 restart arxant-backend
```

### 3. Отключение DISABLE_AUTH

Убедитесь, что в `backend/.env`:
```
DISABLE_AUTH=false
```

### 4. Настройка JWT_SECRET

Используйте надежный секретный ключ:
```
JWT_SECRET="your-very-secure-random-string-here"
```

---

## 📝 Резервное копирование

### Резервная копия базы данных

```bash
# Создание бэкапа
sudo -u postgres pg_dump arxant_crm > /backup/arxant_crm_$(date +%Y%m%d).sql

# Восстановление
sudo -u postgres psql arxant_crm < /backup/arxant_crm_YYYYMMDD.sql
```

### Автоматическое резервное копирование

Создайте cron задачу:
```bash
crontab -e

# Добавьте строку (каждый день в 2:00)
0 2 * * * sudo -u postgres pg_dump arxant_crm > /backup/arxant_crm_$(date +\%Y\%m\%d).sql
```

---

## ✅ Чек-лист после установки

- [ ] Backend запущен через PM2
- [ ] Frontend собран и доступен через Nginx
- [ ] База данных создана и миграции применены
- [ ] Администратор создан
- [ ] SSL сертификат установлен (если используется домен)
- [ ] Firewall настроен
- [ ] DISABLE_AUTH=false в production
- [ ] Резервное копирование настроено
- [ ] Мониторинг настроен

---

## 📞 Поддержка

Если возникли проблемы:
1. Проверьте логи: `pm2 logs arxant-backend`
2. Проверьте конфигурацию: `nginx -t`
3. Проверьте подключение к БД: `npx prisma db pull`
4. Проверьте документацию: `DATABASE_CONNECTION_AUDIT.md`

---

**Версия:** 3.1.0  
**Дата:** 2025-01-XX  
**Статус:** ✅ Готово к production

