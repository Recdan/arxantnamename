# 🔧 Исправление проблемы с миграциями Prisma

## ❌ Проблема

Ошибка: `The table public.User does not exist in the current database`

Это означает, что миграции Prisma не были выполнены или таблицы не были созданы.

## ✅ Решение

### Шаг 1: Проверьте подключение к базе данных

```bash
# Проверьте .env файл
cat /var/www/arxant-crm/backend/.env

# Должен содержать правильный DATABASE_URL
# Пример: DATABASE_URL="postgresql://arxant_user:password@localhost:5432/arxant_crm?schema=public"
```

### Шаг 2: Проверьте, существует ли база данных

```bash
# Подключитесь к PostgreSQL
PGPASSWORD='your-password' psql -h localhost -U arxant_user -d arxant_crm

# Проверьте таблицы
\dt

# Если таблиц нет, выйдите и выполните миграции
\q
```

### Шаг 3: Выполните миграции

```bash
cd /var/www/arxant-crm/backend

# Способ 1: Применить существующие миграции (если они есть)
npx prisma migrate deploy

# Способ 2: Создать и применить новую миграцию
npx prisma migrate dev --name init

# Способ 3: Если миграции не работают, создайте схему напрямую
npx prisma db push --accept-data-loss
```

### Шаг 4: Перегенерируйте Prisma клиент

```bash
npx prisma generate
```

### Шаг 5: Перезапустите backend

```bash
pm2 restart arxant-crm-backend
```

## 🔍 Проверка

После выполнения миграций проверьте:

```bash
# Подключитесь к БД
PGPASSWORD='your-password' psql -h localhost -U arxant_user -d arxant_crm

# Проверьте таблицы
\dt

# Должны быть таблицы:
# - User
# - Vehicle
# - Service
# - WorkOrder
# - и другие...

# Выйдите
\q
```

## 🚀 Создание администратора

После выполнения миграций создайте администратора:

```bash
cd /var/www/arxant-crm/backend
node create-admin.js
```

Или через Prisma Studio:

```bash
npx prisma studio
```

## ⚠️ Если ничего не помогает

Если миграции не работают, создайте таблицы вручную через SQL:

```bash
# Подключитесь к БД
PGPASSWORD='your-password' psql -h localhost -U arxant_user -d arxant_crm
```

Затем выполните SQL команды из файла `database/migrations/000_full_system_schema.sql` (если он существует) или создайте таблицу User вручную:

```sql
CREATE TABLE IF NOT EXISTS "User" (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'CLIENT',
    position VARCHAR(100),
    address TEXT,
    phone VARCHAR(50),
    "discountCard" DECIMAL(5, 2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "User_email_key" ON "User"(email);
CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User"(role);
```

**Выход:**

```sql
\q
```

После создания таблицы вручную:

```bash
cd /var/www/arxant-crm/backend
npx prisma generate
pm2 restart arxant-crm-backend
```

---

**Дата создания**: 2025-01-XX  
**Версия**: 1.0.0

