# 🚀 Установка в Production режиме

## ⚡ Быстрый старт (1 команда)

```bash
DOMAIN_NAME=arxant-servis.ru EMAIL=admin@example.com ./install.sh
```

Или используйте новый скрипт:

```bash
./install-production.sh -d arxant-servis.ru -e admin@example.com
```

## 📋 Варианты использования

### Вариант 1: Через переменные окружения (рекомендуется)

```bash
DOMAIN_NAME=arxant-servis.ru \
EMAIL=admin@example.com \
./install.sh
```

### Вариант 2: Через новый скрипт install-production.sh

```bash
./install-production.sh -d arxant-servis.ru -e admin@example.com
```

### Вариант 3: С дополнительными параметрами

```bash
./install-production.sh \
  -d arxant-servis.ru \
  -e admin@example.com \
  -p /opt/arxant-crm \
  --db-name arxant_crm \
  --db-user arxant_user \
  --db-password my_secure_password
```

### Вариант 4: Без SSL (установите позже)

```bash
DOMAIN_NAME=arxant-servis.ru ./install.sh
# SSL можно установить позже: certbot --nginx -d arxant-servis.ru
```

## ✅ Что установится автоматически

- ✅ **Production режим** (по умолчанию)
- ✅ **PostgreSQL** (обязательно для синхронизации)
- ✅ **Backend API** (автоматически)
- ✅ **Синхронизация данных** (включена)
- ✅ **Пароль БД** (генерируется автоматически, если не указан)
- ✅ **SSL сертификат** (если указан email)

## 📝 Параметры по умолчанию

- **Режим**: Production
- **PostgreSQL**: Устанавливается автоматически
- **Путь проекта**: `/var/www/arxant-crm`
- **База данных**: `arxant_crm`
- **Пользователь БД**: `arxant_user`
- **Пароль БД**: Генерируется автоматически (если не указан)
- **Хост БД**: `localhost`
- **Порт БД**: `5432`

## 🔧 Параметры командной строки (install-production.sh)

```bash
./install-production.sh [OPTIONS]

Опции:
  -d, --domain DOMAIN       Доменное имя (обязательно)
  -e, --email EMAIL         Email для Let's Encrypt SSL
  -p, --path PATH           Путь установки (по умолчанию: /var/www/arxant-crm)
  --db-name NAME            Имя базы данных (по умолчанию: arxant_crm)
  --db-user USER            Пользователь БД (по умолчанию: arxant_user)
  --db-password PASSWORD    Пароль БД (по умолчанию: генерируется)
  --no-ssl                  Не устанавливать SSL сертификат
  -h, --help                Показать справку
```

## 📊 Пример полной установки

```bash
# 1. Подключитесь к серверу
ssh root@your-server-ip

# 2. Загрузите проект
cd /opt
git clone <your-repo> arxant-crm
cd arxant-crm

# 3. Запустите установку
chmod +x install.sh install-production.sh

# Вариант A: Простой (только домен)
DOMAIN_NAME=arxant-servis.ru ./install.sh

# Вариант B: С email для SSL
DOMAIN_NAME=arxant-servis.ru EMAIL=admin@example.com ./install.sh

# Вариант C: Через новый скрипт
./install-production.sh -d arxant-servis.ru -e admin@example.com
```

## ⚠️ Важные замечания

### 1. Пароль БД

Если пароль не указан, он будет сгенерирован автоматически и **показан в конце установки**. Обязательно сохраните его!

Пароль также сохраняется в: `/var/www/arxant-crm/backend/.env`

### 2. SSL сертификат

Для установки SSL сертификата:
- Укажите email: `EMAIL=admin@example.com`
- Убедитесь, что DNS настроен (A-запись указывает на IP сервера)
- Порт 80 должен быть открыт

Если SSL не установился автоматически, установите позже:
```bash
certbot --nginx -d arxant-servis.ru
```

### 3. Аутентификация

После установки **обязательно** измените в production:

```bash
nano /var/www/arxant-crm/backend/.env
# Измените: DISABLE_AUTH=false
pm2 restart arxant-crm-backend
```

## 🔍 Проверка установки

```bash
# Проверка backend
curl http://localhost:3001/health

# Проверка PM2
pm2 status

# Проверка сайта
curl http://arxant-servis.ru

# Проверка SSL (если установлен)
curl https://arxant-servis.ru
```

## 📖 Дополнительная документация

- `VPS_INSTALLATION_GUIDE.md` - Полное руководство
- `QUICK_VPS_INSTALL.md` - Быстрая инструкция
- `SYNC_SETUP.md` - Настройка синхронизации

## 🆘 Помощь

Если возникли проблемы:

1. Проверьте логи: `pm2 logs arxant-crm-backend`
2. Проверьте Nginx: `sudo nginx -t`
3. Проверьте БД: `sudo -u postgres psql -d arxant_crm`
4. См. раздел "Устранение неполадок" в `VPS_INSTALLATION_GUIDE.md`

