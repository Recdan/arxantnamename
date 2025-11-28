# 🚀 ПОЛНАЯ ИНСТРУКЦИЯ ПО УСТАНОВКЕ CRM АВТОСЕРВИС v5.1.5

## 📋 Содержание

1. [Что нового в v5.1.5](#что-нового-в-v515)
2. [Что нового в v5.1.4](#что-нового-в-v514)
3. [Что нового в v5.1.3](#что-нового-в-v513)
3. [Что нового в v5.1.2](#что-нового-в-v512)
4. [Что нового в v5.1.0](#что-нового-в-v510)
5. [Требования](#требования)
6. [Подготовка к установке](#подготовка-к-установке)
7. [Автоматическая установка](#автоматическая-установка)
8. [Ручная установка](#ручная-установка)
9. [Проверка установки](#проверка-установки)
10. [Настройка после установки](#настройка-после-установки)
11. [Управление сервисами](#управление-сервисами)
12. [Решение проблем](#решение-проблем)
13. [Обновление](#обновление)

---

## 🆕 Что нового в v5.1.5

### Критические исправления:

1. **КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Проблема с авторизацией (долгая загрузка)**
   - Убран дополнительный запрос `getUser` после успешного `login`
   - Используются данные из ответа `login` напрямую, что ускоряет авторизацию
   - Добавлены таймауты для `createUserSession` (10 секунд)
   - Улучшена обработка ошибок с fallback на локальную авторизацию
   - Если сервер недоступен, пользователь все равно авторизуется локально
   - Модальное окно закрывается и CRM показывается даже при проблемах с сервером

2. **Улучшена обработка ошибок в `createSession`**
   - Добавлен fallback - если создание сессии на сервере не удалось, пользователь авторизуется локально
   - Используется существующий токен из ответа `login`
   - Пробрасывается ошибка для обработки в `handleLogin`

3. **Добавлены таймауты для API методов**
   - `getUser`: таймаут 10 секунд
   - `createUserSession`: таймаут 10 секунд
   - Предотвращает долгое ожидание при недоступности сервера

### Почему это важно:

- **Без исправления авторизации:** Пользователь не может войти в систему, долгая загрузка без результата
- **Без fallback:** Если сервер недоступен, пользователь не может авторизоваться
- **Без таймаутов:** Запросы зависают, пользователь не видит реакции

### Связанные файлы:

- `LOGIN_TIMEOUT_FIX_v5.1.5.md` - подробное описание исправлений
- `LOGIN_FIX_v5.1.3.md` - предыдущие исправления авторизации

---

## 🆕 Что нового в v5.1.4

### Критические исправления:

1. **КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Ошибка TypeScript с PORT**
   - Исправлена ошибка компиляции TypeScript: `PORT` теперь правильно преобразуется в число через `parseInt()`
   - Добавлена проверка сборки backend без ошибок TypeScript
   - Улучшена диагностика ошибок сборки

2. **Улучшена авторизация**
   - Добавлены таймауты для запросов авторизации (15 секунд)
   - Добавлены индикаторы загрузки при входе и регистрации
   - Улучшена обработка ошибок с понятными сообщениями
   - Кнопки блокируются во время обработки запросов

3. **Улучшена проверка работоспособности**
   - Добавлена проверка сборки backend без ошибок TypeScript
   - Добавлена проверка размера собранного backend файла
   - Улучшена проверка API endpoints
   - Добавлена проверка доступности через Nginx

4. **Улучшена диагностика**
   - Создан файл `URGENT_BACKEND_FIX.md` для экстренного исправления
   - Создан файл `LOGIN_FIX_v5.1.3.md` с исправлениями авторизации
   - Обновлены все инструкции по диагностике

### Почему это важно:

- **Без исправления PORT:** Backend не компилируется, установка завершается ошибкой
- **Без таймаутов в авторизации:** Запросы зависают, пользователь не видит реакции
- **Без индикаторов загрузки:** Пользователь не понимает, что происходит
- **С исправлениями:** Все работает корректно, ошибки обрабатываются, пользователь видит статус операций

---

## 🆕 Что нового в v5.1.3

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

### Почему это важно:

- **Без обработки ошибок:** Сервер может падать при неожиданных ошибках
- **Без graceful shutdown:** Данные могут теряться при остановке сервера
- **Без проверки БД в health check:** Невозможно определить, почему API не работает
- **Без правильной конфигурации systemd:** Сервис может не запускаться или зависать
- **С исправлениями:** Сервер стабильно работает, ошибки обрабатываются, диагностика упрощена

---

## 🆕 Что нового в v5.1.2

### Критические исправления:

1. **КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ ДИЗАЙНА**
   - Исправлен синтаксис импорта Tailwind CSS (`@import "tailwindcss"` вместо `@tailwind base/components/utilities`)
   - Добавлены базовые стили для `body` и `#root` (черный фон, белый текст)
   - Добавлены классы градиентов вручную для Tailwind v4 (`.from-slate-950`, `.via-black`, `.to-slate-900`, и т.д.)
   - Обновлена конфигурация Tailwind для явного определения цветов

2. **Улучшена проверка сборки frontend**
   - Добавлена проверка размера CSS файла (должен быть > 90 KB)
   - Добавлена проверка наличия классов градиентов в собранном CSS
   - Улучшена диагностика проблем с дизайном

3. **Документация**
   - Создан файл `DESIGN_FIX_v5.1.2.md` с подробными инструкциями
   - Обновлена инструкция по установке
   - Добавлены разделы по решению проблем с дизайном

### Почему это важно:

- **Без правильного синтаксиса Tailwind v4:** Классы не генерируются, дизайн не применяется
- **Без базовых стилей body:** Браузер использует стили по умолчанию (белый фон)
- **Без классов градиентов:** Градиенты не отображаются, дизайн теряет визуальную привлекательность
- **С исправлениями:** Все классы генерируются, градиенты работают, дизайн отображается полностью

---

## 🆕 Что нового в v5.1.0

### Исправления:

1. **Исправлена проблема с отображением дизайна сайта**
   - Удалены inline стили из `index.html`
   - Все стили теперь только в CSS файле
   - Tailwind CSS правильно собирается и применяется

2. **Улучшена конфигурация Nginx**
   - Правильная раздача статических файлов (CSS, JS)
   - Кеширование статических ресурсов
   - Правильные MIME типы
   - Отключение кеширования для `index.html`

3. **Улучшена функция сборки проекта**
   - Проверка наличия CSS и JS файлов после сборки
   - Проверка содержимого `index.html`
   - Автоматическая установка прав доступа

4. **Улучшена функция проверки установки**
   - Проверка доступности frontend через Nginx
   - Проверка содержимого отдаваемого HTML
   - Проверка наличия JS файлов

### Документация:

- Создан файл `DESIGN_FIX_v4.5.4.md` с подробными инструкциями
- Обновлена инструкция по установке
- Добавлены разделы по решению проблем с дизайном

---

## 🎯 Требования

### Системные требования:
- **ОС:** Ubuntu 20.04, 22.04 или 24.04
- **RAM:** Минимум 2 GB (рекомендуется 4 GB)
- **Диск:** Минимум 10 GB свободного места
- **Процессор:** 2+ ядра

### Программное обеспечение:
- **Node.js:** 18+ (скрипт установит автоматически)
- **PostgreSQL:** 12+ (опционально, можно установить автоматически)
- **Nginx:** (скрипт установит автоматически)

### Сетевые требования:
- Открытые порты: 80 (HTTP), 443 (HTTPS, опционально), 22 (SSH)
- Доменное имя (опционально, можно использовать IP)

---

## 📦 Подготовка к установке

### 1. Подключение к серверу

```bash
ssh root@your-server-ip
```

Или с использованием sudo:

```bash
ssh user@your-server-ip
sudo su
```

### 2. Загрузка проекта на сервер

#### Вариант A: Через Git (если проект в репозитории)

```bash
cd /tmp
git clone https://your-repo-url.git arxant-crm
cd arxant-crm
```

#### Вариант B: Через SCP (загрузка архива)

На локальной машине:

```bash
tar -czf arxant-crm.tar.gz arxant-crm/
scp arxant-crm.tar.gz root@your-server-ip:/tmp/
```

На сервере:

```bash
cd /tmp
tar -xzf arxant-crm.tar.gz
cd arxant-crm
```

#### Вариант C: Прямая загрузка файлов

Используйте любой удобный способ (FTP, SFTP, rsync) для загрузки всех файлов проекта в директорию на сервере.

### 3. Подготовка скрипта установки

```bash
# Переход в директорию проекта
cd /path/to/arxant-crm

# Сделать скрипт исполняемым
chmod +x install.sh
```

---

## 🚀 Автоматическая установка

### Запуск установки

```bash
sudo ./install.sh
```

### Процесс установки

Скрипт установки выполнит следующие шаги автоматически:

1. **Проверка прав доступа** - убедится, что запущен от root
2. **Определение ОС** - проверит версию Ubuntu
3. **Запрос параметров** - попросит ввести:
   - Доменное имя (или localhost)
   - Установить ли PostgreSQL
   - Пароль для базы данных (или автогенерация)
   - Установить ли SSL сертификат
4. **Обновление системы** - обновит пакеты Ubuntu
5. **Установка базовых пакетов** - установит необходимые утилиты
6. **Установка Node.js** - установит Node.js 20.x
7. **Установка PostgreSQL** - установит и настроит БД (если выбрано)
8. **Настройка базы данных** - создаст БД и пользователя
9. **Установка Nginx** - установит веб-сервер
10. **Копирование файлов** - скопирует проект в `/var/www/arxant-crm`
11. **Настройка окружения** - создаст `.env` файлы
12. **Установка зависимостей** - установит npm пакеты
13. **Настройка Prisma** - сгенерирует клиент и применит миграции
14. **Сборка проекта** - соберет frontend и backend
15. **Настройка Nginx** - создаст конфигурацию
16. **Настройка SSL** - установит сертификат (если выбрано)
17. **Создание сервисов** - создаст systemd сервисы
18. **Настройка firewall** - откроет необходимые порты
19. **Проверка работоспособности** - проверит все компоненты
20. **Создание администратора** - предложит создать админа

### Пример интерактивного ввода

```
Введите доменное имя (или нажмите Enter для пропуска): example.com
Установить PostgreSQL? (y/n, по умолчанию y): y
Введите пароль для базы данных (или нажмите Enter для автогенерации): [Enter]
Установить SSL сертификат? (y/n, по умолчанию n): y
Создать администратора? (y/n, по умолчанию y): y
Email администратора: admin@example.com
Пароль администратора: SecurePassword123
Имя администратора: Администратор
```

---

## 🔧 Ручная установка

Если автоматическая установка не подходит, можно выполнить установку вручную:

### 1. Установка зависимостей системы

```bash
apt-get update
apt-get upgrade -y
apt-get install -y curl wget git build-essential nginx postgresql postgresql-contrib
```

### 2. Установка Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
```

### 3. Настройка PostgreSQL

```bash
# Создание пользователя и БД
sudo -u postgres psql <<EOF
CREATE USER arxant_crm_user WITH PASSWORD 'your_password';
CREATE DATABASE arxant_crm OWNER arxant_crm_user;
GRANT ALL PRIVILEGES ON DATABASE arxant_crm TO arxant_crm_user;
\q
EOF
```

### 4. Копирование проекта

```bash
mkdir -p /var/www/arxant-crm
cp -r /path/to/project/* /var/www/arxant-crm/
chown -R www-data:www-data /var/www/arxant-crm
```

### 5. Настройка переменных окружения

**Backend (.env):**

```bash
cd /var/www/arxant-crm/backend
cat > .env <<EOF
DATABASE_URL="postgresql://arxant_crm_user:your_password@localhost:5432/arxant_crm?schema=public"
PORT=3001
NODE_ENV=production
JWT_SECRET=$(openssl rand -base64 64)
CORS_ORIGIN=http://your-domain.com
EOF
```

**Frontend (.env.production):**

```bash
cd /var/www/arxant-crm
cat > .env.production <<EOF
VITE_API_URL=http://your-domain.com
EOF
```

### 6. Установка зависимостей

```bash
# Frontend
cd /var/www/arxant-crm
npm install

# Backend
cd /var/www/arxant-crm/backend
npm install
```

### 7. Настройка Prisma

```bash
cd /var/www/arxant-crm/backend
npx prisma generate
npx prisma migrate deploy
```

### 8. Сборка проекта

```bash
# Backend
cd /var/www/arxant-crm/backend
npm run build

# Frontend
cd /var/www/arxant-crm
npm run build
```

### 9. Настройка Nginx

Создайте файл `/etc/nginx/sites-available/arxant-crm`:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        root /var/www/arxant-crm/dist;
        try_files $uri $uri/ /index.html;
        index index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:3001/health;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
```

Активируйте конфигурацию:

```bash
ln -s /etc/nginx/sites-available/arxant-crm /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx
```

### 10. Создание systemd сервиса

Создайте файл `/etc/systemd/system/arxant-crm-backend.service`:

```ini
[Unit]
Description=Arxant CRM Backend
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/arxant-crm/backend
Environment="NODE_ENV=production"
EnvironmentFile=/var/www/arxant-crm/backend/.env
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Запустите сервис:

```bash
systemctl daemon-reload
systemctl enable arxant-crm-backend
systemctl start arxant-crm-backend
```

---

## ✅ Проверка установки

### 1. Проверка сервисов

```bash
# Backend
systemctl status arxant-crm-backend

# Nginx
systemctl status nginx

# PostgreSQL
systemctl status postgresql
```

### 2. Проверка портов

```bash
# Backend порт
curl http://localhost:3001/health

# Frontend
curl http://localhost/
```

### 3. Проверка логов

```bash
# Backend логи
journalctl -u arxant-crm-backend -f

# Nginx логи
tail -f /var/log/nginx/error.log
tail -f /var/log/nginx/access.log
```

### 4. Проверка в браузере

Откройте в браузере:
- `http://your-domain.com` - должен открыться frontend
- `http://your-domain.com/api/health` - должен вернуть `{"status":"ok"}`

---

## ⚙️ Настройка после установки

### 1. Создание администратора

#### Вариант A: Через Prisma Studio

```bash
cd /var/www/arxant-crm/backend
npx prisma studio
```

Откройте `http://localhost:5555` и создайте пользователя в таблице `User`:
- `email`: ваш email
- `password`: хеш пароля (используйте bcrypt)
- `role`: `ADMIN`
- `name`: ваше имя

#### Вариант B: Через API (после первого входа)

После регистрации первого пользователя, обновите его роль в БД:

```bash
sudo -u postgres psql arxant_crm <<EOF
UPDATE "User" SET role = 'ADMIN' WHERE email = 'your-email@example.com';
\q
EOF
```

### 2. Настройка резервного копирования

Создайте скрипт `/usr/local/bin/backup-arxant-crm.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/arxant-crm"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Backup базы данных
PGPASSWORD="your_password" pg_dump -U arxant_crm_user arxant_crm > $BACKUP_DIR/db_$DATE.sql

# Backup файлов
tar -czf $BACKUP_DIR/files_$DATE.tar.gz /var/www/arxant-crm

# Удаление старых бэкапов (старше 7 дней)
find $BACKUP_DIR -type f -mtime +7 -delete
```

Сделайте исполняемым и добавьте в cron:

```bash
chmod +x /usr/local/bin/backup-arxant-crm.sh
crontab -e
# Добавьте строку:
0 2 * * * /usr/local/bin/backup-arxant-crm.sh
```

### 3. Настройка мониторинга

Установите мониторинг (опционально):

```bash
# Установка PM2 для мониторинга
npm install -g pm2

# Запуск через PM2
cd /var/www/arxant-crm/backend
pm2 start dist/index.js --name arxant-crm-backend
pm2 save
pm2 startup
```

---

## 🔄 Управление сервисами

### Backend сервис

```bash
# Статус
systemctl status arxant-crm-backend

# Запуск
systemctl start arxant-crm-backend

# Остановка
systemctl stop arxant-crm-backend

# Перезапуск
systemctl restart arxant-crm-backend

# Логи
journalctl -u arxant-crm-backend -f

# Последние 100 строк логов
journalctl -u arxant-crm-backend -n 100
```

### Nginx

```bash
# Статус
systemctl status nginx

# Перезапуск
systemctl restart nginx

# Перезагрузка конфигурации
systemctl reload nginx

# Проверка конфигурации
nginx -t
```

### PostgreSQL

```bash
# Статус
systemctl status postgresql

# Запуск
systemctl start postgresql

# Остановка
systemctl stop postgresql

# Перезапуск
systemctl restart postgresql
```

---

## 🐛 Решение проблем

### Проблема: Сайт отображается без стилей (простая HTML страница или белая страница с текстом)

**Симптомы:**
- Сайт показывает только текст без стилей
- Нет React приложения
- Белый экран или простая HTML страница
- Нет градиентов, анимаций и красивого дизайна
- Только темный фон и белый текст, но без градиентов и полного дизайна

**Решение (v5.1.2):**

1. **Проверьте размер CSS файла (КРИТИЧНО!):**
```bash
cd /var/www/arxant-crm
CSS_FILE=$(find dist/assets -name "*.css" -type f | head -1)
if [ -n "$CSS_FILE" ]; then
    CSS_SIZE=$(stat -c%s "$CSS_FILE" 2>/dev/null || stat -f%z "$CSS_FILE" 2>/dev/null)
    CSS_SIZE_KB=$((CSS_SIZE / 1024))
    echo "Размер CSS файла: ${CSS_SIZE_KB} KB"
    
    if [ "$CSS_SIZE_KB" -lt 90 ]; then
        echo "⚠️ CSS файл слишком мал! Не все классы Tailwind сгенерированы."
        echo "Проверяем наличие классов градиентов..."
        grep -q "\.from-slate-950\|\.via-black\|\.to-slate-900" "$CSS_FILE" && echo "✅ Классы найдены" || echo "❌ Классы НЕ найдены!"
    fi
fi
```

2. **Пересоберите frontend (ВАЖНО!):**
```bash
cd /var/www/arxant-crm
rm -rf dist
npm run build
```

3. **Проверьте наличие CSS файла:**
```bash
ls -la dist/assets/*.css
# Должен быть файл типа index-*.css размером > 90 KB
```

4. **Проверьте наличие классов градиентов в CSS:**
```bash
CSS_FILE=$(find dist/assets -name "*.css" -type f | head -1)
grep -E "\.from-slate-950|\.via-black|\.to-slate-900|\.text-white" "$CSS_FILE"
# Должны быть найдены классы градиентов
```

5. **Проверьте содержимое index.html:**
```bash
cat dist/index.html | grep -E "(css|js)"
# Должны быть ссылки на CSS и JS файлы
```

6. **Установите права доступа:**
```bash
chown -R www-data:www-data /var/www/arxant-crm/dist
chmod -R 755 /var/www/arxant-crm/dist
```

7. **Проверьте конфигурацию Nginx:**
```bash
nginx -t
systemctl reload nginx
```

8. **Очистите кеш браузера:**
   - Ctrl+Shift+R (Windows/Linux)
   - Cmd+Shift+R (Mac)

9. **Проверьте консоль браузера (F12):**
   - Нет ли ошибок загрузки CSS?
   - Нет ли ошибок JavaScript?
   - Загружается ли CSS файл в Network tab?
   - Какой размер CSS файла? (должен быть > 90 KB)

10. **Если проблема не решена, проверьте исходный код:**
```bash
# Проверьте, что src/index.css содержит классы градиентов
grep -E "\.from-slate-950|\.via-black|\.to-slate-900" src/index.css

# Проверьте, что tailwind.config.js содержит определение цветов
grep -E "slate:|cyan:" tailwind.config.js
```

11. **См. подробную инструкцию:**
   - `DESIGN_FIX_v5.1.2.md` - КРИТИЧЕСКОЕ исправление дизайна v5.1.2
   - `FRONTEND_DISPLAY_FIX.md` - общие проблемы с отображением

### Проблема: Backend не запускается

**Решение:**

1. Проверьте логи:
```bash
journalctl -u arxant-crm-backend -n 50
```

2. Проверьте переменные окружения:
```bash
cat /var/www/arxant-crm/backend/.env
```

3. Проверьте подключение к БД:
```bash
cd /var/www/arxant-crm/backend
npx prisma db pull
```

4. Проверьте порт:
```bash
netstat -tulpn | grep 3001
```

### Проблема: Таймауты API и недоступность backend (v5.1.3)

**Симптомы:**
- Все API запросы таймаутятся (`TimeoutError: signal timed out`)
- `TypeError: Failed to fetch`
- `net::ERR_CONNECTION_TIMED_OUT`
- Frontend использует fallback данные

**⚡ Быстрое решение (5 минут):**
См. файл `QUICK_FIX_BACKEND_TIMEOUT.md` для экстренного исправления.

**Подробное решение:**

1. **Проверьте статус backend сервиса:**
```bash
systemctl status arxant-crm-backend
```

2. **Проверьте, что сервис запущен:**
```bash
systemctl is-active arxant-crm-backend
# Должно вывести: active
```

3. **Проверьте health endpoint:**
```bash
curl http://localhost:3001/health
```
Ожидаемый ответ:
```json
{
  "status": "ok",
  "timestamp": "...",
  "database": "connected"
}
```

4. **Проверьте логи backend:**
```bash
journalctl -u arxant-crm-backend -f
# или последние 50 строк:
journalctl -u arxant-crm-backend -n 50
```

5. **Проверьте доступность порта:**
```bash
netstat -tlnp | grep 3001
# или
ss -tlnp | grep 3001
```

6. **Проверьте подключение к базе данных:**
```bash
cd /var/www/arxant-crm/backend
npx prisma db pull
```

7. **Перезапустите backend сервис:**
```bash
systemctl restart arxant-crm-backend
sleep 5
systemctl status arxant-crm-backend
```

8. **Проверьте конфигурацию systemd сервиса:**
```bash
cat /etc/systemd/system/arxant-crm-backend.service
```

9. **Если сервис не запускается, проверьте:**
   - Запущен ли PostgreSQL: `systemctl status postgresql`
   - Правильность `DATABASE_URL` в `backend/.env`
   - Права доступа к файлам: `ls -la /var/www/arxant-crm/backend/dist/`

10. **Если проблема не решена:**
```bash
# Остановите сервис
systemctl stop arxant-crm-backend

# Проверьте, что порт свободен
netstat -tlnp | grep 3001

# Запустите backend вручную для диагностики
cd /var/www/arxant-crm/backend
node dist/index.js
# Проверьте вывод на ошибки
```

11. **См. подробные инструкции:**
   - `URGENT_BACKEND_FIX.md` - 🚨 СРОЧНОЕ исправление (если backend не отвечает)
   - `QUICK_FIX_BACKEND_TIMEOUT.md` - ⚡ Быстрое исправление (5 минут)
   - `BACKEND_DIAGNOSTICS.md` - 🔍 Подробная диагностика проблем
   - `BACKEND_TIMEOUT_FIX_v5.1.3.md` - КРИТИЧЕСКОЕ исправление таймаутов v5.1.3
   - `FIX_DOMAIN_TYPO.md` - 🔧 Исправление опечатки в домене (ERR_NAME_NOT_RESOLVED)
   - `LOGIN_TIMEOUT_FIX_v5.1.5.md` - 🔧 Исправление проблемы с авторизацией (долгая загрузка)
   - `BACKEND_TIMEOUT_CRITICAL_FIX.md` - 🚨 КРИТИЧЕСКОЕ исправление таймаутов API запросов

### Проблема: Авторизация не работает (долгая загрузка)

**Симптомы:**
- После ввода логина и пароля долгая загрузка
- Модальное окно не закрывается
- Пользователь не авторизуется
- Кнопка "Войти" показывает "Вход..." но ничего не происходит

**Решение:**

1. **Проверьте backend:**
```bash
systemctl status arxant-crm-backend
curl http://localhost:3001/health
```

2. **Проверьте .env.production:**
```bash
cd /var/www/arxant-crm
cat .env.production | grep VITE_API_URL
# Должно быть: VITE_API_URL=https://arxant-servis.ru/api (без опечаток)
```

3. **Пересоберите frontend:**
```bash
cd /var/www/arxant-crm
npm run build
chown -R www-data:www-data dist
chmod -R 755 dist
systemctl reload nginx
```

4. **Очистите кеш браузера:**
   - Нажмите Ctrl+Shift+R (или Cmd+Shift+R на Mac)
   - Или откройте сайт в режиме инкогнито

5. **Проверьте логи backend:**
```bash
journalctl -u arxant-crm-backend -n 50
```

**См. подробную инструкцию:** `LOGIN_TIMEOUT_FIX_v5.1.5.md`

### Проблема: Все API запросы таймаутятся (критическая проблема)

**Симптомы:**
- Все API запросы таймаутятся (TimeoutError)
- `GET /api/reviews/published` - TimeoutError
- `GET /api/user-settings/*` - TimeoutError
- `GET /health` - TimeoutError
- `POST /api/visitors/track` - ERR_CONNECTION_TIMED_OUT

**Это указывает на то, что backend сервер не отвечает или недоступен.**

**Решение:**

1. **Проверьте статус backend:**
```bash
systemctl status arxant-crm-backend
```

2. **Если сервис не запущен, запустите его:**
```bash
systemctl start arxant-crm-backend
sleep 5
systemctl status arxant-crm-backend
```

3. **Проверьте health endpoint:**
```bash
curl http://localhost:3001/health
```

4. **Проверьте логи backend:**
```bash
journalctl -u arxant-crm-backend -n 50
```

5. **Проверьте, что порт 3001 слушается:**
```bash
netstat -tlnp | grep 3001
```

6. **Проверьте подключение к БД:**
```bash
cd /var/www/arxant-crm/backend
npx prisma db pull
```

7. **Перезапустите сервисы:**
```bash
systemctl restart arxant-crm-backend
systemctl reload nginx
```

**См. подробную инструкцию:** `BACKEND_TIMEOUT_CRITICAL_FIX.md`

### Проблема: Ошибка ERR_NAME_NOT_RESOLVED (опечатка в домене)

**Симптомы:**
- `net::ERR_NAME_NOT_RESOLVED` для домена `arxanr-servis.ru`
- Запросы не проходят из-за неправильного домена
- Опечатка: `arxanr-servis.ru` вместо `arxant-servis.ru`

**Решение:**

1. **Исправьте .env.production на VPS:**
```bash
cd /var/www/arxant-crm

# Исправьте опечатку
sed -i 's/arxanr-servis/arxant-servis/g' .env.production

# Убедитесь, что URL правильный
sed -i 's|VITE_API_URL=.*|VITE_API_URL=https://arxant-servis.ru/api|' .env.production

# Проверьте результат
cat .env.production | grep VITE_API_URL
```

2. **Пересоберите frontend:**
```bash
npm run build
chown -R www-data:www-data dist
chmod -R 755 dist
systemctl reload nginx
```

3. **Проверьте результат:**
   - Очистите кеш браузера (Ctrl+Shift+R)
   - Откройте сайт заново
   - Проверьте консоль (F12) - запросы должны идти на `arxant-servis.ru`

**См. подробную инструкцию:** `FIX_DOMAIN_TYPO.md`

### Проблема: Frontend не открывается

**Решение:**

1. Проверьте, собран ли frontend:
```bash
ls -la /var/www/arxant-crm/dist/
```

2. Проверьте права доступа:
```bash
chown -R www-data:www-data /var/www/arxant-crm/dist
```

3. Проверьте конфигурацию Nginx:
```bash
nginx -t
cat /etc/nginx/sites-available/arxant-crm
```

### Проблема: Ошибки базы данных

**Решение:**

1. Проверьте подключение:
```bash
sudo -u postgres psql -U arxant_crm_user -d arxant_crm
```

2. Примените миграции вручную:
```bash
cd /var/www/arxant-crm/backend
npx prisma migrate deploy
```

3. Проверьте логи PostgreSQL:
```bash
tail -f /var/log/postgresql/postgresql-*.log
```

### Проблема: SSL сертификат не работает

**Решение:**

1. Проверьте сертификат:
```bash
certbot certificates
```

2. Обновите сертификат:
```bash
certbot renew
```

3. Проверьте конфигурацию Nginx:
```bash
cat /etc/nginx/sites-available/arxant-crm
```

---

## 🔄 Обновление

### Обновление с v5.1.0 до v5.1.2 (КРИТИЧЕСКОЕ - исправление дизайна)

```bash
cd /var/www/arxant-crm

# Остановка сервисов
systemctl stop arxant-crm-backend

# Обновление кода
git pull  # или загрузите новые файлы

# Установка зависимостей
npm install

# КРИТИЧЕСКОЕ: Пересборка frontend (обязательно!)
rm -rf dist
npm run build

# Проверка размера CSS файла
CSS_FILE=$(find dist/assets -name "*.css" -type f | head -1)
if [ -n "$CSS_FILE" ]; then
    CSS_SIZE=$(stat -c%s "$CSS_FILE" 2>/dev/null || stat -f%z "$CSS_FILE" 2>/dev/null)
    CSS_SIZE_KB=$((CSS_SIZE / 1024))
    echo "Размер CSS файла: ${CSS_SIZE_KB} KB"
    if [ "$CSS_SIZE_KB" -lt 90 ]; then
        echo "⚠️ ВНИМАНИЕ: CSS файл слишком мал! Проверьте src/index.css"
    fi
fi

# Установка прав доступа
chown -R www-data:www-data dist
chmod -R 755 dist

# Перезагрузка Nginx
systemctl reload nginx

# Запуск сервисов
systemctl start arxant-crm-backend

# Проверка
systemctl status arxant-crm-backend
```

**ВАЖНО:** После обновления обязательно проверьте, что CSS файл имеет размер > 90 KB и содержит классы градиентов!

### Обновление с v5.0.0 до v5.1.0

```bash
cd /var/www/arxant-crm

# Остановка сервисов
systemctl stop arxant-crm-backend

# Обновление кода
git pull  # или загрузите новые файлы

# Обновление зависимостей
npm install
cd backend && npm install

# Применение миграций (если есть новые)
cd backend
npx prisma migrate deploy

# Пересборка frontend (ВАЖНО для исправления дизайна)
cd ..
npm run build

# Установка прав доступа
chown -R www-data:www-data dist
chmod -R 755 dist

# Перезагрузка Nginx
systemctl reload nginx

# Запуск сервисов
systemctl start arxant-crm-backend
```

### Автоматическое обновление

```bash
cd /var/www/arxant-crm
git pull  # или загрузите новые файлы
sudo ./install.sh  # запустите установщик снова
```

**Примечание:** Скрипт установки автоматически пересоберет проект и установит все необходимые права доступа.

### Ручное обновление

```bash
# Остановка сервисов
systemctl stop arxant-crm-backend

# Обновление кода
cd /var/www/arxant-crm
git pull  # или загрузите новые файлы

# Обновление зависимостей
npm install
cd backend && npm install

# Применение миграций
npx prisma migrate deploy

# Пересборка frontend и backend
cd ..
npm run build
cd backend && npm run build

# Установка прав доступа
cd ..
chown -R www-data:www-data dist
chmod -R 755 dist

# Перезагрузка Nginx
systemctl reload nginx

# Запуск сервисов
systemctl start arxant-crm-backend
cd backend && npm run build

# Запуск сервисов
systemctl start arxant-crm-backend
```

---

## 📞 Поддержка

Если возникли проблемы:

1. Проверьте логи всех сервисов
2. Убедитесь, что все зависимости установлены
3. Проверьте конфигурацию файлов
4. Обратитесь к документации проекта

---

## ✅ Чеклист после установки

- [ ] Backend сервис запущен и работает
- [ ] Frontend открывается в браузере
- [ ] API отвечает на запросы
- [ ] База данных подключена
- [ ] SSL сертификат установлен (если использовался)
- [ ] Создан администратор
- [ ] Настроено резервное копирование
- [ ] Firewall настроен правильно
- [ ] Все логи проверены на ошибки

---

**🎉 Установка завершена! Проект готов к использованию!**
