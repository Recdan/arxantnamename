# ✅ Исправление проблем с ролями пользователей v3.3.0

## 📋 Проблемы

1. **При регистрации пользователю автоматически выдается роль admin** вместо client
2. **Если пользователю выдать роль admin вручную, доступ остается как у клиента** - не обновляется currentUser

## ✅ Исправления

### 1. Регистрация - всегда роль CLIENT

**Backend:** `backend/src/controllers/AuthController.ts`
- При регистрации через сайт роль **всегда** устанавливается как `CLIENT`
- Убрана возможность передачи роли через API при регистрации
- Роль жестко задана в коде: `role: 'CLIENT'`

**Frontend:** `App.tsx` (функция `handleRegister`)
- Добавлена дополнительная проверка: если с сервера пришла роль не CLIENT, принудительно устанавливается CLIENT
- Правильное преобразование роли из формата Prisma (ADMIN/EMPLOYEE/CLIENT) в формат фронтенда (admin/employee/client)

**Изменения:**
```typescript
// Backend - всегда CLIENT
const user = await prisma.user.create({
    data: {
        name,
        email,
        password: hashedPassword,
        role: 'CLIENT', // Всегда CLIENT при регистрации через сайт
        phone: phone || undefined,
        isActive: true
    }
});

// Frontend - дополнительная проверка
if (userRole !== 'client') {
    console.warn('Предупреждение: При регистрации получена роль', userRole, ', принудительно устанавливаем CLIENT');
    userRole = 'client';
}
```

### 2. Обновление currentUser при изменении роли

**Проблема:** При изменении роли пользователя через админ-панель `currentUser` в localStorage не обновлялся, поэтому доступ оставался прежним.

**Решение:**
1. `handleSaveUser` в `AdminDashboard` теперь сохраняет через API и получает обновленные данные с сервера
2. Если изменяется текущий пользователь, вызывается callback `onUserUpdate`
3. `onUserUpdate` обновляет `currentUser` и `userSession` с актуальными данными

**Изменения:**

**App.tsx:**
```typescript
// AdminDashboard получает callback для обновления currentUser
<AdminDashboard 
    user={currentUser} 
    onUserUpdate={(updatedUser) => {
        // Обновляем currentUser при изменении роли
        const session: UserSession = {
            user: updatedUser,
            expiresAt: now + sessionDuration
        };
        setUserSession(session);
        setCurrentUser(updatedUser);
    }}
/>

// handleSaveUser в AdminDashboard
if (user && user.id === updatedUserFrontend.id) {
    if (onUserUpdate) {
        onUserUpdate(updatedUserFrontend);
    }
}
```

### 3. Правильное преобразование ролей

**Проблема:** Роли из Prisma (ADMIN, EMPLOYEE, CLIENT) не всегда правильно преобразовывались в формат фронтенда (admin, employee, client).

**Решение:**
- Добавлено явное преобразование ролей во всех местах:
  - При входе (`handleLogin`)
  - При регистрации (`handleRegister`)
  - При обновлении пользователя (`handleSaveUser`)

**Код:**
```typescript
let userRole: UserRole;
const roleFromServer = response.user.role?.toString().toUpperCase();
if (roleFromServer === 'ADMIN') {
    userRole = 'admin';
} else if (roleFromServer === 'EMPLOYEE') {
    userRole = 'employee';
} else {
    userRole = 'client'; // По умолчанию CLIENT
}
```

### 4. Улучшенная обработка ролей в UserController

**Backend:** `backend/src/controllers/UserController.ts`
- При создании пользователя: если роль не указана или не распознана, устанавливается `CLIENT`
- При обновлении пользователя: роль проверяется и преобразуется в правильный формат (ADMIN/EMPLOYEE/CLIENT)
- Пароли хешируются через bcrypt при создании и обновлении

**Изменения:**
```typescript
// При создании
if (!userData.role) {
    userData.role = 'CLIENT'; // По умолчанию CLIENT
}

// При обновлении
if (updateData.role) {
    const roleUpper = updateData.role.toString().toUpperCase();
    if (['ADMIN', 'EMPLOYEE', 'CLIENT'].includes(roleUpper)) {
        updateData.role = roleUpper;
    } else {
        delete updateData.role; // Оставляем текущую роль
    }
}
```

---

## 🔍 Проверка работы

### 1. Регистрация нового пользователя

**Шаги:**
1. Откройте сайт
2. Зарегистрируйте нового пользователя
3. Проверьте в БД: `SELECT id, name, email, role FROM "User" WHERE email = 'новый_email';`
4. **Ожидаемый результат:** `role = 'CLIENT'`

### 2. Изменение роли вручную

**Шаги:**
1. Войдите как администратор
2. Откройте раздел "Пользователи"
3. Найдите пользователя, зарегистрированного через сайт
4. Измените роль на `admin` или `employee`
5. Сохраните
6. **Ожидаемый результат:** 
   - Роль обновилась в БД
   - Если это текущий пользователь, он автоматически получил доступ администратора
   - Перезагрузите страницу - доступ должен сохраниться

### 3. Проверка доступа после изменения роли

**Шаги:**
1. Зарегистрируйте пользователя через сайт (роль CLIENT)
2. Войдите как этот пользователь
3. Войдите как администратор в другом браузере/вкладке
4. Измените роль пользователя на `admin`
5. Вернитесь к пользователю и обновите страницу (F5)
6. **Ожидаемый результат:** Пользователь видит полный доступ администратора

---

## 📝 Файлы для загрузки на сервер

1. `App.tsx` - исправлена регистрация и обновление currentUser
2. `backend/src/controllers/AuthController.ts` - всегда CLIENT при регистрации
3. `backend/src/controllers/UserController.ts` - правильная обработка ролей и паролей

---

## 🚀 Применение исправлений

```bash
cd /var/www/arxant-crm

# Обновить backend
cd backend
npm install
npm run build
pm2 restart arxant-backend

# Обновить frontend
cd ..
npm install
npm run build
systemctl reload nginx
```

---

## ✅ Итоговый результат

1. ✅ При регистрации через сайт роль **всегда CLIENT**
2. ✅ При изменении роли вручную `currentUser` **автоматически обновляется**
3. ✅ Доступ изменяется **сразу** после изменения роли (для текущего пользователя)
4. ✅ После перезагрузки страницы доступ **сохраняется** (роль берется из БД)

---

**Версия:** 3.3.0  
**Дата:** 2025-01-XX  
**Статус:** ✅ Готово к production

