# 🚀 Полное руководство по установке на VPS с синхронизацией данных

## 📋 Обзор

Это руководство поможет вам установить CRM Автосервис на VPS с полной поддержкой синхронизации данных между устройствами через PostgreSQL базу данных.

## ✅ Что будет установлено

- ✅ Node.js 20.x
- ✅ PostgreSQL (база данных)
- ✅ Nginx (веб-сервер)
- ✅ PM2 (менеджер процессов)
- ✅ Backend API (Node.js + Express + Prisma)
- ✅ Frontend (React + Vite)
- ✅ SSL сертификат (Let's Encrypt)

## 🔧 Требования

### Минимальные требования к серверу:
- **ОС**: Ubuntu 20.04+ / Debian 11+
- **RAM**: 2 GB (рекомендуется 4 GB)
- **CPU**: 2 ядра (рекомендуется 4 ядра)
- **Диск**: 20 GB свободного места
- **Сеть**: Статический IP-адрес или доменное имя

### Что нужно подготовить:
1. ✅ VPS сервер с Ubuntu/Debian
2. ✅ Доменное имя (или IP-адрес)
3. ✅ Доступ по SSH (root или sudo)
4. ✅ Файлы проекта

## 📦 Шаг 1: Подготовка сервера

### 1.1 Подключение к серверу

```bash
ssh root@your-server-ip
# или
ssh user@your-server-ip
```

### 1.2 Обновление системы

```bash
sudo apt update && sudo apt upgrade -y
```

## 📤 Шаг 2: Загрузка проекта на сервер

### Вариант A: Через Git (рекомендуется)

```bash
cd /opt
git clone <your-repository-url> arxant-crm
cd arxant-crm
```

### Вариант B: Через SCP

**На локальном компьютере:**

```bash
# Создайте архив (исключая node_modules)
tar -czf arxant-crm.tar.gz \
    --exclude='node_modules' \
    --exclude='backend/node_modules' \
    --exclude='.git' \
    --exclude='dist' \
    --exclude='backend/dist' \
    .

# Загрузите на сервер
scp arxant-crm.tar.gz root@your-server-ip:/root/
```

**На сервере:**

```bash
cd /opt
tar -xzf /root/arxant-crm.tar.gz -C arxant-crm
cd arxant-crm
```

### Вариант C: Через SFTP

Используйте FileZilla, WinSCP или другой SFTP клиент для загрузки файлов в `/opt/arxant-crm`

## 🚀 Шаг 3: Запуск автоматической установки

```bash
cd /opt/arxant-crm
chmod +x install.sh
sudo ./install.sh
```

### Что спросит скрипт:

1. **Доменное имя** (например: `arxant-servis.ru`)
2. **Путь установки** (по умолчанию: `/var/www/arxant-crm`)
3. **Email для Let's Encrypt** (для SSL сертификата)
4. **Production режим?** (y/n, по умолчанию: y)
5. **Установить PostgreSQL и backend?** (y/n, по умолчанию: **y** ✅)
6. **Имя базы данных** (по умолчанию: `arxant_crm`)
7. **Пользователь БД** (по умолчанию: `arxant_user`)
8. **Пароль БД** (введите надежный пароль)
9. **Хост БД** (по умолчанию: `localhost`)
10. **Порт БД** (по умолчанию: `5432`)

## ⏱️ Время установки

Установка займет примерно **10-15 минут** в зависимости от скорости интернета и сервера.

## 📝 Что делает скрипт

### 1. Обновление системы
- Обновляет пакеты системы
- Устанавливает базовые инструменты

### 2. Установка Node.js
- Устанавливает Node.js 20.x
- Устанавливает npm

### 3. Установка PostgreSQL
- Устанавливает PostgreSQL
- Создает базу данных
- Создает пользователя БД
- Настраивает права доступа

### 4. Установка Nginx
- Устанавливает Nginx
- Настраивает конфигурацию
- Настраивает проксирование API запросов

### 5. Настройка проекта
- Устанавливает зависимости frontend
- Собирает frontend проект
- Создает `.env.production` с `VITE_API_URL`

### 6. Настройка Backend
- Устанавливает зависимости backend
- Создает `.env` с настройками БД
- Генерирует Prisma клиент
- Выполняет миграции БД
- Собирает backend
- Запускает через PM2

### 7. Настройка SSL
- Устанавливает Let's Encrypt сертификат
- Настраивает автоматическое обновление

### 8. Настройка Firewall
- Открывает порты 80, 443, 22
- Включает UFW

## ✅ Проверка установки

### 1. Проверка сайта

Откройте в браузере: `http://your-domain.com`

### 2. Проверка Backend API

```bash
curl http://localhost:3001/health
# Должен вернуть: {"status":"ok","timestamp":"..."}
```

### 3. Проверка PM2

```bash
pm2 status
# Должен показать процесс arxant-crm-backend
```

### 4. Проверка PostgreSQL

```bash
sudo -u postgres psql -c "\l"
# Должна быть видна база данных arxant_crm
```

### 5. Проверка синхронизации

1. Откройте сайт в двух разных браузерах
2. Создайте заказ-наряд в первом браузере
3. Обновите страницу во втором браузере
4. Заказ-наряд должен появиться! 🎉

## 🔧 Полезные команды

### Управление Backend

```bash
# Статус
pm2 status arxant-crm-backend

# Логи
pm2 logs arxant-crm-backend

# Перезапуск
pm2 restart arxant-crm-backend

# Остановка
pm2 stop arxant-crm-backend
```

### Управление Nginx

```bash
# Перезагрузка
sudo systemctl reload nginx

# Статус
sudo systemctl status nginx

# Логи
sudo tail -f /var/log/nginx/arxant-crm-error.log
```

### Управление PostgreSQL

```bash
# Подключение к БД
sudo -u postgres psql -d arxant_crm

# Список баз данных
sudo -u postgres psql -c "\l"

# Prisma Studio (веб-интерфейс для БД)
cd /var/www/arxant-crm/backend
npx prisma studio
# Откроется на http://localhost:5555
```

### Обновление проекта

```bash
cd /var/www/arxant-crm
./update.sh
```

### Создание бэкапа

```bash
cd /var/www/arxant-crm
./backup.sh
```

## 🔐 Безопасность

### ⚠️ Важно: Аутентификация временно отключена

Скрипт устанавливает `DISABLE_AUTH=true` в `backend/.env` для тестирования.

**В production обязательно:**

1. Откройте файл:
   ```bash
   nano /var/www/arxant-crm/backend/.env
   ```

2. Измените:
   ```env
   DISABLE_AUTH=false
   ```

3. Реализуйте систему аутентификации (логин/регистрация)

4. Перезапустите backend:
   ```bash
   pm2 restart arxant-crm-backend
   ```

### Дополнительные меры безопасности

1. **Измените пароль БД** на более надежный
2. **Настройте firewall** (уже сделано скриптом)
3. **Регулярно обновляйте систему**: `sudo apt update && sudo apt upgrade`
4. **Используйте SSH ключи** вместо паролей
5. **Настройте fail2ban** для защиты от брутфорса

## 🐛 Устранение неполадок

### Проблема: Backend не запускается

```bash
# Проверьте логи
pm2 logs arxant-crm-backend

# Проверьте .env файл
cat /var/www/arxant-crm/backend/.env

# Проверьте подключение к БД
cd /var/www/arxant-crm/backend
npx prisma db pull
```

### Проблема: База данных не создана

```bash
# Создайте вручную
sudo -u postgres psql <<EOF
CREATE USER arxant_user WITH PASSWORD 'your_password';
CREATE DATABASE arxant_crm OWNER arxant_user;
GRANT ALL PRIVILEGES ON DATABASE arxant_crm TO arxant_user;
\q
EOF
```

### Проблема: Синхронизация не работает

1. Проверьте, что backend запущен: `pm2 status`
2. Проверьте API: `curl http://localhost:3001/health`
3. Проверьте `.env.production`: `cat /var/www/arxant-crm/.env.production`
4. Проверьте консоль браузера на ошибки (F12)

### Проблема: Nginx не проксирует API

Проверьте конфигурацию:
```bash
cat /etc/nginx/sites-available/arxant-crm
sudo nginx -t
sudo systemctl reload nginx
```

## 📊 Мониторинг

### Просмотр логов

```bash
# Backend логи
pm2 logs arxant-crm-backend --lines 100

# Nginx логи
sudo tail -f /var/log/nginx/arxant-crm-access.log
sudo tail -f /var/log/nginx/arxant-crm-error.log

# Системные логи
sudo journalctl -u nginx -f
```

### Мониторинг ресурсов

```bash
# Использование памяти
free -h

# Использование диска
df -h

# Процессы
htop
# или
top
```

## 🔄 Обновление

### Автоматическое обновление

```bash
cd /var/www/arxant-crm
./update.sh
```

### Ручное обновление

```bash
cd /var/www/arxant-crm

# Обновить код (если используется git)
git pull

# Обновить зависимости frontend
npm install
npm run build

# Обновить backend
cd backend
npm install
npm run build
npx prisma migrate deploy
npx prisma generate

# Перезапустить
pm2 restart arxant-crm-backend
sudo systemctl reload nginx
```

## 📞 Поддержка

Если возникли проблемы:

1. Проверьте логи (см. раздел "Мониторинг")
2. Проверьте документацию: `SYNC_SETUP.md`, `INTEGRATION_GUIDE.md`
3. Проверьте, что все сервисы запущены:
   ```bash
   systemctl status nginx
   pm2 status
   systemctl status postgresql
   ```

## ✅ Готово!

После установки ваш сайт будет доступен по адресу: `http://your-domain.com`

Данные будут автоматически синхронизироваться между всеми устройствами через PostgreSQL базу данных! 🎉

