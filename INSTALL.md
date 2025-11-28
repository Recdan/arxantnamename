# 📦 Руководство по установке CRM Автосервис на VPS

## 📋 Содержание

1. [Подготовка проекта к переносу](#подготовка-проекта-к-переносу)
2. [Загрузка проекта на VPS](#загрузка-проекта-на-vps)
3. [Запуск установочного скрипта](#запуск-установочного-скрипта)
4. [Ввод данных при установке](#ввод-данных-при-установке)
5. [Проверка работы сайта](#проверка-работы-сайта)
6. [Обновление проекта](#обновление-проекта)
7. [Создание бэкапов](#создание-бэкапов)
8. [Решение проблем](#решение-проблем)

---

## 🚀 Подготовка проекта к переносу

### 1. Локальная проверка проекта

Перед переносом на VPS убедитесь, что проект работает локально:

```bash
# Установка зависимостей
npm install

# Запуск в режиме разработки
npm run dev

# Проверка сборки для production
npm run build
```

### 2. Подготовка файлов

Убедитесь, что в проекте есть все необходимые файлы:

- ✅ `package.json` - зависимости проекта
- ✅ `vite.config.ts` - конфигурация Vite
- ✅ `index.html` - главная страница
- ✅ `App.tsx` - основной компонент
- ✅ `install.sh` - установочный скрипт (должен быть исполняемым)

### 3. Проверка зависимостей

Убедитесь, что все зависимости указаны в `package.json`. Проект использует:

- React 19.2.0
- Vite 6.2.0
- TypeScript 5.8.2
- Tailwind CSS (через CDN)

---

## 📤 Загрузка проекта на VPS

### Вариант 1: Через Git (рекомендуется)

Если проект находится в Git репозитории:

```bash
# На VPS
cd /var/www
git clone <URL_ВАШЕГО_РЕПОЗИТОРИЯ> arxant-crm
cd arxant-crm
```

### Вариант 2: Через SCP

```bash
# С локального компьютера
scp -r /путь/к/проекту/* root@ВАШ_IP:/var/www/arxant-crm/
```

### Вариант 3: Через SFTP

Используйте любой SFTP клиент (FileZilla, WinSCP и т.д.) для загрузки файлов.

### Вариант 4: Через архив

```bash
# На локальном компьютере
tar -czf arxant-crm.tar.gz --exclude='node_modules' --exclude='.git' .

# Загрузка на VPS
scp arxant-crm.tar.gz root@ВАШ_IP:/tmp/

# На VPS
cd /var/www
tar -xzf /tmp/arxant-crm.tar.gz -C arxant-crm
```

---

## 🛠️ Запуск установочного скрипта

### 1. Подключение к VPS

```bash
ssh root@ВАШ_IP
```

### 2. Переход в директорию проекта

```bash
cd /var/www/arxant-crm
# или туда, куда вы загрузили проект
```

### 3. Сделать скрипт исполняемым

```bash
chmod +x install.sh
```

### 4. Запуск установки

```bash
sudo ./install.sh
```

**Важно:** Скрипт должен запускаться с правами root (sudo).

---

## 📝 Ввод данных при установке

Во время установки скрипт попросит ввести следующие данные:

### 1. Доменное имя
```
Введите доменное имя (например: example.com): 
```
**Пример:** `arxant-service.ru` или `crm.example.com`

**Важно:** 
- Домен должен быть настроен и указывать на IP вашего VPS
- DNS записи должны быть настроены заранее

### 2. Путь для установки проекта
```
Введите путь для установки проекта (по умолчанию: /var/www/arxant-crm):
```
**По умолчанию:** `/var/www/arxant-crm`

Можно оставить по умолчанию, нажав Enter.

### 3. Email для Let's Encrypt
```
Введите email для Let's Encrypt (для уведомлений):
```
**Пример:** `admin@example.com`

Этот email используется для:
- Получения уведомлений об истечении SSL сертификата
- Восстановления доступа к Let's Encrypt аккаунту

### 4. Режим работы
```
Использовать production режим? (y/n, по умолчанию: y):
```
- **y** - Production режим (рекомендуется)
  - Проект собирается (`npm run build`)
  - Статические файлы раздаются через Nginx
  - Оптимизировано для production
  
- **n** - Development режим
  - Запускается Vite dev server
  - Используется PM2 для управления процессом
  - Подходит для разработки

### 5. Установка базы данных (опционально)
```
Установить PostgreSQL и backend? (y/n, по умолчанию: n):
```
- **n** - Без базы данных (рекомендуется для начала)
  - Приложение использует localStorage для хранения данных
  - Все данные хранятся в браузере пользователя
  - Не требует настройки БД
  
- **y** - С базой данных PostgreSQL
  - Устанавливается PostgreSQL
  - Настраивается backend API
  - Выполняются миграции БД
  - Требует ввода параметров БД:
    - Имя базы данных (по умолчанию: `arxant_crm`)
    - Имя пользователя БД (по умолчанию: `arxant_user`)
    - Пароль пользователя БД (обязательно)
    - Хост БД (по умолчанию: `localhost`)
    - Порт БД (по умолчанию: `5432`)

---

## ✅ Проверка работы сайта

### 1. Проверка локально на сервере

```bash
# Проверка статуса Nginx
systemctl status nginx

# Проверка доступности сайта
curl -I http://localhost

# Проверка логов
tail -f /var/log/nginx/arxant-crm-error.log
```

### 2. Проверка из браузера

Откройте в браузере:
- `http://ВАШ_ДОМЕН` - должен открыться сайт
- `https://ВАШ_ДОМЕН` - должен открыться сайт с SSL (если SSL установлен)

### 3. Проверка SSL сертификата

```bash
# Проверка статуса сертификата
certbot certificates

# Тест обновления сертификата
certbot renew --dry-run
```

### 4. Проверка PM2 (если используется dev режим)

```bash
# Статус процессов
pm2 status

# Логи
pm2 logs arxant-crm

# Мониторинг
pm2 monit
```

---

## 🔄 Обновление проекта

### Автоматическое обновление

Используйте скрипт обновления:

```bash
cd /var/www/arxant-crm
sudo ./update.sh
```

Скрипт выполняет:
1. Обновление кода (если используется Git)
2. Установку новых зависимостей фронтенда
3. Сборку проекта
4. Обновление backend (если установлен):
   - Установка зависимостей
   - Сборка backend
   - Выполнение миграций БД (если используется)
   - Перезапуск backend через PM2
5. Перезагрузку Nginx
6. Перезапуск PM2 для dev режима (если используется)

### Ручное обновление

```bash
cd /var/www/arxant-crm

# Если используется Git
git pull

# Установка зависимостей
npm install

# Сборка проекта
npm run build

# Перезагрузка Nginx
sudo systemctl reload nginx

# Перезапуск PM2 (если используется)
pm2 restart arxant-crm
```

### Обновление через Git с сохранением изменений

Если вы вносили изменения в файлы на сервере:

```bash
cd /var/www/arxant-crm

# Сохранение изменений
git stash

# Обновление
git pull

# Восстановление изменений (если нужно)
git stash pop

# Сборка и перезапуск
npm install
npm run build
sudo systemctl reload nginx
```

---

## 💾 Создание бэкапов

### Автоматический бэкап

Используйте скрипт бэкапа:

```bash
cd /var/www/arxant-crm
sudo ./backup.sh
```

Бэкапы сохраняются в `/var/backups/arxant-crm/` с именем:
- `backup_YYYYMMDD_HHMMSS.tar.gz`

Скрипт автоматически удаляет бэкапы старше 30 дней.

### Ручной бэкап

```bash
# Создание бэкапа файлов
tar -czf /var/backups/arxant-crm/backup_$(date +%Y%m%d_%H%M%S).tar.gz \
    -C /var/www/arxant-crm \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='dist' \
    --exclude='backend/dist' \
    --exclude='backend/node_modules' \
    .

# Бэкап базы данных (если используется PostgreSQL)
# Извлечение параметров из .env
DB_URL=$(grep DATABASE_URL /var/www/arxant-crm/backend/.env | cut -d '=' -f2 | tr -d '"')
DB_USER=$(echo $DB_URL | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
DB_PASS=$(echo $DB_URL | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
DB_HOST=$(echo $DB_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
DB_PORT=$(echo $DB_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
DB_NAME=$(echo $DB_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')

# Создание бэкапа БД
PGPASSWORD=$DB_PASS pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME > \
    /var/backups/arxant-crm/db_backup_$(date +%Y%m%d_%H%M%S).sql
```

### Восстановление из бэкапа

```bash
# Остановка сервисов (если нужно)
sudo systemctl stop nginx
pm2 stop arxant-crm  # если используется
pm2 stop arxant-crm-backend  # если используется backend

# Восстановление файлов
cd /var/www/arxant-crm
tar -xzf /var/backups/arxant-crm/backup_YYYYMMDD_HHMMSS.tar.gz

# Установка зависимостей и сборка фронтенда
npm install
npm run build

# Восстановление backend (если используется)
if [ -d "backend" ]; then
    cd backend
    npm install
    npm run build
    cd ..
fi

# Восстановление базы данных (если используется)
if [ -f "/var/backups/arxant-crm/db_backup_YYYYMMDD_HHMMSS.sql" ]; then
    # Извлечение параметров из .env
    DB_URL=$(grep DATABASE_URL backend/.env | cut -d '=' -f2 | tr -d '"')
    DB_USER=$(echo $DB_URL | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
    DB_PASS=$(echo $DB_URL | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
    DB_HOST=$(echo $DB_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
    DB_PORT=$(echo $DB_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
    DB_NAME=$(echo $DB_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')
    
    # Восстановление БД
    PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME < \
        /var/backups/arxant-crm/db_backup_YYYYMMDD_HHMMSS.sql
fi

# Запуск сервисов
sudo systemctl start nginx
pm2 start arxant-crm  # если используется
pm2 start arxant-crm-backend  # если используется backend
```

### Настройка автоматических бэкапов

Добавьте в crontab для ежедневных бэкапов:

```bash
# Редактирование crontab
crontab -e

# Добавьте строку (бэкап каждый день в 3:00)
0 3 * * * /var/www/arxant-crm/backup.sh >> /var/log/arxant-backup.log 2>&1
```

---

## 🔧 Решение проблем

### Проблема: Сайт не открывается

**Быстрая диагностика:**
```bash
# Запустите скрипт диагностики
cd /var/www/arxant-crm
sudo bash diagnose.sh
```

**Ручная проверка:**
```bash
# 1. Проверка статуса Nginx
systemctl status nginx

# 2. Проверка конфигурации Nginx
nginx -t

# 3. Проверка, что файлы собраны
ls -la /var/www/arxant-crm/dist

# 4. Проверка локальной доступности
curl -I http://localhost

# 5. Проверка логов
tail -f /var/log/nginx/arxant-crm-error.log

# 6. Проверка DNS
dig arxant-servis.ru

# 7. Проверка Firewall
ufw status

# 8. Перезапуск Nginx
systemctl restart nginx
```

**Частые проблемы:**

1. **Nginx не запущен:**
   ```bash
   sudo systemctl start nginx
   sudo systemctl enable nginx
   ```

2. **Файлы не собраны:**
   ```bash
   cd /var/www/arxant-crm
   rm -rf node_modules package-lock.json
   npm install
   npm run build
   ```

3. **Неправильные права доступа:**
   ```bash
   sudo chown -R www-data:www-data /var/www/arxant-crm
   sudo chmod -R 755 /var/www/arxant-crm
   ```

4. **DNS не настроен:**
   - Проверьте настройки DNS у вашего регистратора домена
   - Убедитесь, что A-запись указывает на IP вашего сервера
   - Подождите до 24 часов для распространения DNS

5. **Firewall блокирует порт 80:**
   ```bash
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw reload
   ```

6. **Конфигурация Nginx не активирована:**
   ```bash
   sudo ln -sf /etc/nginx/sites-available/arxant-crm /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

### Проблема: Ошибка 502 Bad Gateway

**Решение:**
```bash
# Проверка, запущен ли dev server (если используется dev режим)
pm2 status

# Если не запущен
cd /var/www/arxant-crm
pm2 start ecosystem.config.js

# Проверка порта
netstat -tlnp | grep 3000
```

### Проблема: SSL сертификат не установился

**Решение:**
```bash
# Ручная установка SSL
certbot --nginx -d ВАШ_ДОМЕН

# Проверка DNS настроек
dig ВАШ_ДОМЕН

# Проверка доступности домена
curl -I http://ВАШ_ДОМЕН
```

### Проблема: Ошибки при сборке проекта

**Решение:**
```bash
# Очистка кеша
rm -rf node_modules package-lock.json
npm cache clean --force

# Переустановка зависимостей
npm install

# Проверка версии Node.js (должна быть 18+)
node -v

# Сборка с подробным выводом
npm run build -- --debug
```

### Проблема: Недостаточно прав

**Решение:**
```bash
# Установка правильных прав
sudo chown -R www-data:www-data /var/www/arxant-crm
sudo chmod -R 755 /var/www/arxant-crm
```

### Проблема: Порт 80/443 занят

**Решение:**
```bash
# Проверка, что использует порты
sudo lsof -i :80
sudo lsof -i :443

# Остановка конфликтующих сервисов
sudo systemctl stop apache2  # если установлен Apache
```

---

## 📊 Мониторинг и логи

### Логи Nginx

```bash
# Ошибки
tail -f /var/log/nginx/arxant-crm-error.log

# Доступы
tail -f /var/log/nginx/arxant-crm-access.log
```

### Логи PM2 (если используется)

```bash
# Все логи
pm2 logs arxant-crm

# Только ошибки
pm2 logs arxant-crm --err

# Только вывод
pm2 logs arxant-crm --out
```

### Мониторинг ресурсов

```bash
# Использование диска
df -h

# Использование памяти
free -h

# Процессы Node.js
ps aux | grep node

# Статус PM2
pm2 status
pm2 monit
```

---

## 🔐 Безопасность

### Рекомендации по безопасности

1. **Регулярные обновления:**
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

2. **Настройка Firewall:**
   ```bash
   sudo ufw status
   sudo ufw allow 22/tcp  # SSH
   sudo ufw allow 80/tcp  # HTTP
   sudo ufw allow 443/tcp # HTTPS
   ```

3. **Отключение root логина через SSH:**
   ```bash
   # Создание нового пользователя
   adduser deploy
   usermod -aG sudo deploy
   
   # Настройка SSH
   nano /etc/ssh/sshd_config
   # Установите: PermitRootLogin no
   ```

4. **Регулярные бэкапы:**
   - Настройте автоматические бэкапы через cron
   - Храните бэкапы на отдельном сервере

5. **Мониторинг:**
   - Настройте мониторинг доступности сайта
   - Настройте алерты при ошибках

---

## 📞 Поддержка

Если возникли проблемы:

1. Проверьте логи (см. раздел "Мониторинг и логи")
2. Убедитесь, что все зависимости установлены
3. Проверьте версии Node.js и npm
4. Убедитесь, что порты не заняты другими сервисами
5. Проверьте настройки DNS для домена

---

## 📚 Дополнительная информация

### Структура проекта после установки

```
/var/www/arxant-crm/
├── dist/              # Собранные файлы (production)
├── node_modules/      # Зависимости фронтенда
├── src/               # Исходный код
├── public/            # Публичные файлы
├── backend/           # Backend (если установлен)
│   ├── dist/          # Собранный backend
│   ├── src/           # Исходный код backend
│   ├── prisma/        # Prisma схемы и миграции
│   ├── .env           # Переменные окружения
│   └── package.json   # Зависимости backend
├── package.json       # Зависимости проекта
├── vite.config.ts     # Конфигурация Vite
├── install.sh         # Установочный скрипт
├── update.sh          # Скрипт обновления
└── backup.sh          # Скрипт бэкапа
```

### Архитектура системы

**Вариант 1: Без базы данных (по умолчанию)**
- Frontend: React SPA с Vite
- Хранилище: localStorage (клиентское)
- Сервер: Nginx (статический сайт)
- Преимущества: Простота, не требует БД, быстрый старт

**Вариант 2: С базой данных**
- Frontend: React SPA с Vite
- Backend: Node.js + Express + TypeScript
- База данных: PostgreSQL
- ORM: Prisma
- Сервер: Nginx (статический сайт + проксирование API)
- Преимущества: Централизованное хранение, масштабируемость

### Полезные команды

```bash
# Перезапуск Nginx
sudo systemctl restart nginx

# Перезагрузка конфигурации Nginx
sudo systemctl reload nginx

# Проверка конфигурации Nginx
sudo nginx -t

# Статус сервисов
sudo systemctl status nginx

# Обновление SSL сертификата
sudo certbot renew

# Просмотр использования диска
du -sh /var/www/arxant-crm/*

# Очистка старых логов
sudo journalctl --vacuum-time=7d

# Работа с PostgreSQL (если установлен)
sudo -u postgres psql
\l                    # Список баз данных
\c arxant_crm         # Подключение к БД
\dt                   # Список таблиц
\q                    # Выход

# Работа с Prisma (если установлен backend)
cd /var/www/arxant-crm/backend
npx prisma studio     # Визуальный редактор БД
npx prisma migrate dev # Создание новой миграции
npx prisma migrate deploy # Применение миграций
npx prisma generate   # Генерация Prisma клиента

# Работа с PM2
pm2 status            # Статус всех процессов
pm2 logs              # Логи всех процессов
pm2 logs arxant-crm-backend # Логи backend
pm2 restart all       # Перезапуск всех процессов
pm2 monit             # Мониторинг в реальном времени
```

---

**Версия документации:** 2.0.0  
**Дата обновления:** 2025-01-XX

