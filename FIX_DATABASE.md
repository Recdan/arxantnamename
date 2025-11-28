# 🔧 Исправление ошибок подключения к базе данных

## Проблема

Ошибка при выполнении миграций:
```
Error: P1000: Authentication failed against database server at `localhost`, 
the provided database credentials for `arxant_user` are not valid.
```

## Решение

Скрипт установки был обновлен для правильной настройки PostgreSQL. Если ошибка все еще возникает, выполните следующие шаги:

### 1. Проверка пользователя PostgreSQL

```bash
# Подключитесь к PostgreSQL как суперпользователь
sudo -u postgres psql

# Проверьте существующих пользователей
\du

# Если пользователь arxant_user существует, удалите его
DROP USER IF EXISTS arxant_user;

# Создайте пользователя заново
CREATE USER arxant_user WITH PASSWORD 'ваш_пароль';

# Выйдите
\q
```

### 2. Проверка базы данных

```bash
sudo -u postgres psql

# Проверьте существующие базы данных
\l

# Если база arxant_crm существует, удалите ее
DROP DATABASE IF EXISTS arxant_crm;

# Создайте базу данных заново
CREATE DATABASE arxant_crm OWNER arxant_user;

# Выдайте права
GRANT ALL PRIVILEGES ON DATABASE arxant_crm TO arxant_user;

# Выйдите
\q
```

### 3. Настройка прав доступа

```bash
sudo -u postgres psql -d arxant_crm

# Выдайте права на схему
GRANT ALL ON SCHEMA public TO arxant_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO arxant_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO arxant_user;

# Выйдите
\q
```

### 4. Проверка подключения

```bash
# Проверьте подключение с паролем
PGPASSWORD='ваш_пароль' psql -h localhost -U arxant_user -d arxant_crm -c "SELECT 1;"
```

Если команда выполняется успешно, подключение работает.

### 5. Обновление .env файла

```bash
cd /var/www/arxant-crm/backend

# Откройте .env файл
nano .env

# Убедитесь, что DATABASE_URL правильный:
# DATABASE_URL="postgresql://arxant_user:ваш_пароль@localhost:5432/arxant_crm?schema=public"
```

**Важно:** Если в пароле есть специальные символы (`:`, `@`, `#`, `$`, `&`, `+`, `,`, `/`, `?`, `=`), они должны быть URL-encoded в DATABASE_URL:
- `:` → `%3A`
- `@` → `%40`
- `#` → `%23`
- `$` → `%24`
- `&` → `%26`
- `+` → `%2B`
- `,` → `%2C`
- `/` → `%2F`
- `?` → `%3F`
- `=` → `%3D`

### 6. Выполнение миграций вручную

```bash
cd /var/www/arxant-crm/backend

# Генерация Prisma клиента
npx prisma generate

# Выполнение миграций
npx prisma migrate deploy

# Или создание новой миграции
npx prisma migrate dev --name init
```

### 7. Проверка конфигурации PostgreSQL

Убедитесь, что PostgreSQL принимает подключения:

```bash
# Проверьте файл pg_hba.conf
sudo nano /etc/postgresql/*/main/pg_hba.conf

# Должна быть строка:
# local   all             all                                     peer
# host    all             all             127.0.0.1/32            md5
# host    all             all             ::1/128                 md5

# Перезапустите PostgreSQL
sudo systemctl restart postgresql
```

## Автоматическое исправление

Если вы хотите переустановить базу данных автоматически:

```bash
# Остановите backend
pm2 stop arxant-crm-backend

# Удалите базу данных и пользователя
sudo -u postgres psql <<EOF
DROP DATABASE IF EXISTS arxant_crm;
DROP USER IF EXISTS arxant_user;
EOF

# Запустите скрипт установки заново (только часть с PostgreSQL)
# Или выполните шаги 1-6 вручную
```

## Проверка после исправления

```bash
# 1. Проверка подключения
PGPASSWORD='ваш_пароль' psql -h localhost -U arxant_user -d arxant_crm -c "SELECT version();"

# 2. Проверка миграций
cd /var/www/arxant-crm/backend
npx prisma migrate status

# 3. Запуск backend
pm2 restart arxant-crm-backend
pm2 logs arxant-crm-backend
```

## Если проблема сохраняется

1. Проверьте логи PostgreSQL:
   ```bash
   sudo tail -f /var/log/postgresql/postgresql-*-main.log
   ```

2. Проверьте, что PostgreSQL запущен:
   ```bash
   sudo systemctl status postgresql
   ```

3. Проверьте, что порт 5432 открыт:
   ```bash
   sudo netstat -tlnp | grep 5432
   ```

4. Попробуйте подключиться через socket:
   ```bash
   psql -U arxant_user -d arxant_crm
   ```

