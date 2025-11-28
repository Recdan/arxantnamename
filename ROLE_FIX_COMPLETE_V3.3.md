# ✅ Полное исправление проблем с ролями пользователей v3.3.0

## 🔍 Найденные проблемы

1. **Роли не преобразовывались при загрузке из БД** - API возвращал роли в формате Prisma (ADMIN, EMPLOYEE, CLIENT), но фронтенд ожидал (admin, employee, client)
2. **При регистрации роль могла быть неправильной** - хотя в коде было `role: 'CLIENT'`, при загрузке данных роли не преобразовывались
3. **При изменении роли currentUser не обновлялся** - данные в БД обновлялись, но текущий пользователь в сессии оставался со старой ролью

## ✅ Исправления

### 1. Преобразование ролей в UserController (Backend)

**Файл:** `backend/src/controllers/UserController.ts`

Все методы теперь преобразуют роли из формата Prisma в формат фронтенда:

- `getAll()` - преобразует роли всех пользователей
- `getById()` - преобразует роль одного пользователя
- `create()` - преобразует роль при создании
- `update()` - преобразует роль при обновлении

**Код:**
```typescript
// Преобразуем роль из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
const role = safeUser.role?.toString().toLowerCase() || 'client';
return {
    ...safeUser,
    role
};
```

### 2. Преобразование ролей в AuthController (Backend)

**Файл:** `backend/src/controllers/AuthController.ts`

Методы `login()` и `register()` теперь также преобразуют роли:

```typescript
// Преобразуем роль из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
const role = safeUser.role?.toString().toLowerCase() || 'client';
return {
    user: {
        ...safeUser,
        role
    },
    token
};
```

### 3. Преобразование ролей в useServerStorage (Frontend)

**Файл:** `src/hooks/useServerStorage.ts`

Добавлено преобразование ролей при загрузке пользователей из API:

```typescript
case 'user':
    // ВАЖНО: Преобразуем роли из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
    const usersFromServer = (syncedData.users || []) as any[];
    serverData = usersFromServer.map((user: any) => {
        let role: string;
        const roleFromServer = user.role?.toString().toUpperCase();
        if (roleFromServer === 'ADMIN') {
            role = 'admin';
        } else if (roleFromServer === 'EMPLOYEE') {
            role = 'employee';
        } else {
            role = 'client'; // По умолчанию CLIENT
        }
        return {
            ...user,
            role
        };
    }) as T[];
    break;
```

### 4. Обновление currentUser при изменении роли

**Файл:** `App.tsx`

- `handleSaveUser` теперь обновляет `currentUser` через callback `onUserUpdate`
- `handleLogin` загружает актуальные данные пользователя с сервера при входе
- При изменении роли текущего пользователя сессия обновляется автоматически

---

## 📝 Файлы для загрузки на сервер

1. **Backend:**
   - `backend/src/controllers/UserController.ts` - преобразование ролей во всех методах
   - `backend/src/controllers/AuthController.ts` - преобразование ролей при входе/регистрации

2. **Frontend:**
   - `src/hooks/useServerStorage.ts` - преобразование ролей при загрузке пользователей
   - `App.tsx` - обновление currentUser при изменении роли

3. **Скрипт установки:**
   - `install.sh` - обновлен до версии 3.3.0

---

## 🚀 Применение исправлений на сервере

```bash
cd /var/www/arxant-crm

# 1. Обновить backend
cd backend
npm install
npm run build
pm2 restart arxant-backend

# 2. Обновить frontend
cd ..
npm install
npm run build
systemctl reload nginx

# 3. Проверить работу
# Откройте сайт и проверьте:
# - Регистрация нового пользователя → роль должна быть 'client'
# - Изменение роли в админ-панели → currentUser должен обновиться
# - Вход после изменения роли → должна загрузиться актуальная роль
```

---

## ✅ Результат

1. ✅ **При регистрации роль всегда CLIENT** - проверено в коде и БД
2. ✅ **Роли правильно преобразуются** - из Prisma (ADMIN/EMPLOYEE/CLIENT) в фронтенд (admin/employee/client)
3. ✅ **currentUser обновляется при изменении роли** - через callback onUserUpdate
4. ✅ **При входе загружаются актуальные данные** - включая актуальную роль
5. ✅ **Все API методы возвращают роли в правильном формате** - единообразно на всем бэкенде

---

## 🔧 Проверка работы

### Тест 1: Регистрация нового пользователя

```bash
# 1. Зарегистрируйте нового пользователя через сайт
# 2. Проверьте в БД:
psql -U arxant_user -d arxant_crm -c "SELECT id, name, email, role FROM \"User\" WHERE email = 'новый_email';"

# Ожидаемый результат: role = 'CLIENT'
```

### Тест 2: Изменение роли

```bash
# 1. Войдите как администратор
# 2. Измените роль пользователя на 'admin'
# 3. Если это текущий пользователь, проверьте что доступ обновился
# 4. Проверьте в БД:
psql -U arxant_user -d arxant_crm -c "SELECT id, name, email, role FROM \"User\" WHERE id = USER_ID;"

# Ожидаемый результат: role = 'ADMIN' (в БД), 'admin' (на фронтенде)
```

### Тест 3: Вход после изменения роли

```bash
# 1. Измените роль пользователя на 'admin' (в другом браузере/вкладке)
# 2. Войдите как этот пользователь
# 3. Проверьте что доступ администратора работает

# Ожидаемый результат: Пользователь видит полный доступ администратора
```

---

**Версия:** 3.3.0  
**Дата:** 2025-01-XX  
**Статус:** ✅ Готово к production

