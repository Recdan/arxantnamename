# 👤 Создание администратора вручную

## ⚠️ ВАЖНО: Перед созданием администратора

**Убедитесь, что миграции базы данных выполнены!**

Если вы получили ошибку `The table public.User does not exist` или `type "public.UserRole" does not exist`, выполните:

### Шаг 1: Создайте типы и таблицы

```bash
cd /var/www/arxant-crm/backend

# Способ 1: Используйте SQL скрипт (рекомендуется)
PGPASSWORD='your-password' psql -h localhost -U arxant_user -d arxant_crm -f fix-database-types.sql

# Способ 2: Используйте Prisma db push
npx prisma db push --accept-data-loss

# Способ 3: Создайте миграцию
npx prisma migrate dev --name init
```

### Шаг 2: Перегенерируйте Prisma клиент

```bash
npx prisma generate
```

### Шаг 3: Перезапустите backend

```bash
pm2 restart arxant-crm-backend
```

**Если ошибка `type "public.UserRole" does not exist`**, выполните SQL скрипт `fix-database-types.sql` который создаст все необходимые типы.

## 📋 Способы создания администратора

### Способ 1: Через Prisma Studio (Рекомендуется) ⭐

Самый простой и безопасный способ:

```bash
# 1. Перейдите в директорию backend
cd /var/www/arxant-crm/backend

# 2. Запустите Prisma Studio
npx prisma studio
```

Откроется браузер на `http://localhost:5555`

**Шаги:**
1. Найдите таблицу `User`
2. Нажмите кнопку "Add record" (Добавить запись)
3. Заполните поля:
   - `name`: Имя администратора (например, "Администратор")
   - `email`: Email администратора (например, "admin@arxant.ru")
   - `password`: Пароль (можно ввести простой, например "admin123")
   - `role`: Выберите `ADMIN` из выпадающего списка
   - `isActive`: `true`
   - `phone`: (опционально) Телефон
   - `address`: (опционально) Адрес
4. Нажмите "Save 1 change"

**Готово!** Администратор создан.

---
PGPASSWORD='TSqtGay2lSTrjf7BwVIJ' psql -h localhost -U arxant_user -d arxant_crm
### Способ 2: Через psql (SQL команды)

Если у вас есть доступ к PostgreSQL:

```bash
# 1. Подключитесь к базе данных
# Пароль БД будет показан в конце установки или в backend/.env
PGPASSWORD='your-db-password' psql -h localhost -U arxant_user -d arxant_crm

# Или через sudo postgres
sudo -u postgres psql -d arxant_crm
```

**SQL команда для создания администратора:**

```sql
INSERT INTO "User" (
    name,
    email,
    password,
    role,
    "isActive",
    "createdAt",
    "updatedAt"
) VALUES (
    'Администратор',
    'admin@arxant.ru',
    'admin123',  -- Пароль (в production используйте сложный пароль!)
    'ADMIN',
    true,
    NOW(),
    NOW()
);
```

**Проверка:**

```sql
SELECT id, name, email, role, "isActive" FROM "User" WHERE role = 'ADMIN';
```

**Выход:**

```sql
\q
```

---

### Способ 3: Через скрипт Node.js (Автоматический)

Создайте файл `create-admin.js`:

```bash
cd /var/www/arxant-crm/backend
nano create-admin.js
```

Вставьте следующий код:

```javascript
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createAdmin() {
    try {
        const admin = await prisma.user.create({
            data: {
                name: 'Администратор',
                email: 'admin@arxant.ru',
                password: 'admin123', // Измените на свой пароль!
                role: 'ADMIN',
                isActive: true,
            }
        });
        
        console.log('✅ Администратор создан успешно!');
        console.log('ID:', admin.id);
        console.log('Email:', admin.email);
        console.log('Role:', admin.role);
    } catch (error) {
        if (error.code === 'P2002') {
            console.error('❌ Пользователь с таким email уже существует');
        } else {
            console.error('❌ Ошибка:', error.message);
        }
    } finally {
        await prisma.$disconnect();
    }
}

createAdmin();
```

**Запуск:**

```bash
node create-admin.js
```

**Удаление скрипта после использования:**

```bash
rm create-admin.js
```

---

### Способ 4: Через API (если DISABLE_AUTH=true)

Если в `backend/.env` установлено `DISABLE_AUTH=true`, можно создать администратора через API:

```bash
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Администратор",
    "email": "admin@arxant.ru",
    "password": "admin123",
    "role": "ADMIN",
    "isActive": true
  }'
```

Или через браузер (если есть Postman или подобный инструмент):
- URL: `http://your-domain.com/api/users`
- Method: `POST`
- Headers: `Content-Type: application/json`
- Body:
```json
{
  "name": "Администратор",
  "email": "admin@arxant.ru",
  "password": "admin123",
  "role": "ADMIN",
  "isActive": true
}
```

---

## 🔐 Важные замечания

### Безопасность паролей

⚠️ **ВНИМАНИЕ**: В текущей версии пароли хранятся в открытом виде (не хешируются).

**Рекомендации:**
1. Используйте сложные пароли (минимум 12 символов, буквы, цифры, символы)
2. После создания администратора измените `DISABLE_AUTH=false` в `backend/.env`
3. В будущих версиях будет добавлено хеширование паролей (bcrypt)

### Роли пользователей

- `ADMIN` - Полный доступ ко всем функциям
- `EMPLOYEE` - Доступ к работе с заказ-нарядами
- `CLIENT` - Доступ только к личному кабинету

### Проверка создания

После создания администратора проверьте:

```bash
# Через psql
PGPASSWORD='your-password' psql -h localhost -U arxant_user -d arxant_crm -c "SELECT id, name, email, role FROM \"User\" WHERE role = 'ADMIN';"

# Или через Prisma Studio
npx prisma studio
```

---

## 🚀 Быстрый способ (рекомендуется)

**Самый простой способ - через Prisma Studio:**

```bash
cd /var/www/arxant-crm/backend
npx prisma studio
```

Откройте `http://localhost:5555`, найдите таблицу `User`, добавьте нового пользователя с ролью `ADMIN`.

**Готово!** 🎉

---

## 📝 Примеры данных для администратора

```json
{
  "name": "Администратор",
  "email": "admin@arxant.ru",
  "password": "Admin123!@#",
  "role": "ADMIN",
  "isActive": true,
  "phone": "+7 (999) 123-45-67",
  "position": "Главный администратор"
}
```

---

**Дата создания**: 2025-01-XX  
**Версия**: 1.0.0

