# 🔧 ИСПРАВЛЕНИЕ ПРОБЛЕМЫ С БАЗОЙ ДАННЫХ

## ⚠️ ВАЖНО

**Скрипт установки автоматически исправляет имена:**
- Дефисы (`-`) автоматически заменяются на подчеркивания (`_`)
- `arxant-crm` → `arxant_crm`
- `arxant-crm_user` → `arxant_crm_user`

Это необходимо, так как PostgreSQL не поддерживает дефисы в именах без кавычек.

---

## 🚨 Проблемы

### Проблема 1: Ошибка аутентификации
При установке возникает ошибка:
```
Error: P1000: Authentication failed against database server
password authentication failed for user "arxant-crm_user"
```

### Проблема 2: Синтаксическая ошибка с дефисом
При создании пользователя возникает ошибка:
```
ERROR: syntax error at or near "-"
LINE 1: CREATE USER arxant-crm_user WITH PASSWORD '...';
```

**Причина:** PostgreSQL не поддерживает дефисы в именах пользователей и баз данных без кавычек.

## ✅ Решение

### Автоматическое исправление

Скрипт установки был обновлен и теперь:
1. ✅ **Автоматически заменяет дефисы на подчеркивания** в именах БД и пользователя
   - `arxant-crm` → `arxant_crm`
   - `arxant-crm_user` → `arxant_crm_user`
2. ✅ Правильно создает пользователя PostgreSQL с кавычками
3. ✅ Правильно устанавливает пароль
4. ✅ Правильно проверяет подключение
5. ✅ Правильно применяет миграции

**Просто запустите установку заново:**

```bash
sudo ./install.sh
```

**Имена будут автоматически исправлены:**
- База данных: `arxant_crm` (вместо `arxant-crm`)
- Пользователь: `arxant_crm_user` (вместо `arxant-crm_user`)

### Ручное исправление (если нужно)

Если проблема сохраняется, выполните вручную:

#### 1. Проверка существования пользователя

```bash
sudo -u postgres psql -c "\du"
```

#### 2. Создание/обновление пользователя

**ВАЖНО:** Используйте подчеркивания вместо дефисов!

```bash
# Если пользователь не существует (используем кавычки для безопасности)
sudo -u postgres psql -c "CREATE USER \"arxant_crm_user\" WITH PASSWORD 'your_password';"

# Если пользователь существует, обновите пароль
sudo -u postgres psql -c "ALTER USER \"arxant_crm_user\" WITH PASSWORD 'your_password';"
```

#### 3. Создание базы данных

```bash
# Используем кавычки для безопасности
sudo -u postgres psql -c "CREATE DATABASE \"arxant_crm\" OWNER \"arxant_crm_user\";"
```

#### 4. Предоставление прав

```bash
# Используем кавычки для безопасности
sudo -u postgres psql -d arxant_crm -c "GRANT ALL PRIVILEGES ON DATABASE \"arxant_crm\" TO \"arxant_crm_user\";"
sudo -u postgres psql -d arxant_crm -c "GRANT ALL ON SCHEMA public TO \"arxant_crm_user\";"
```

#### 5. Проверка подключения

```bash
PGPASSWORD="your_password" psql -h localhost -U arxant_crm_user -d arxant_crm -c "SELECT 1;"
```

#### 6. Обновление .env файла

Убедитесь, что в `/var/www/arxant-crm/backend/.env` правильный DATABASE_URL:

**ВАЖНО:** Используйте подчеркивания в именах!

```env
DATABASE_URL="postgresql://arxant_crm_user:your_password@localhost:5432/arxant_crm?schema=public"
```

**НЕ используйте дефисы:**
```env
# ❌ НЕПРАВИЛЬНО
DATABASE_URL="postgresql://arxant-crm_user:password@localhost:5432/arxant-crm?schema=public"

# ✅ ПРАВИЛЬНО
DATABASE_URL="postgresql://arxant_crm_user:password@localhost:5432/arxant_crm?schema=public"
```

#### 7. Применение миграций

```bash
cd /var/www/arxant-crm/backend
npx prisma migrate deploy
```

## 🔍 Проверка

После исправления проверьте:

```bash
# Проверка подключения
cd /var/www/arxant-crm/backend
npx prisma db pull

# Проверка миграций
npx prisma migrate status
```

## 📝 Важные замечания

1. **Пароль должен быть в кавычках** в DATABASE_URL, если содержит специальные символы
2. **Имя пользователя и БД** должны совпадать в .env и PostgreSQL
3. **Права доступа** должны быть предоставлены на схему public

## 🆘 Если проблема сохраняется

1. Проверьте логи PostgreSQL:
```bash
tail -f /var/log/postgresql/postgresql-*.log
```

2. Проверьте конфигурацию PostgreSQL:
```bash
sudo -u postgres psql -c "SHOW hba_file;"
cat /etc/postgresql/*/main/pg_hba.conf
```

3. Убедитесь, что PostgreSQL принимает локальные подключения:
```bash
# В pg_hba.conf должна быть строка:
local   all             all                                     peer
host    all             all             127.0.0.1/32            md5
```

---

**Обновленный скрипт установки автоматически исправляет все эти проблемы!**
