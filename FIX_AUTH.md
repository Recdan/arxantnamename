# 🔐 Исправление авторизации

## Проблема

Администратор создался, но авторизация в личный кабинет не происходит.

## Причина

Фронтенд пытался проверять пароль напрямую из массива `users`, но:
1. Пароли не возвращаются с сервера (фильтруются в UserController)
2. Пароли должны проверяться на сервере, а не на клиенте
3. Не было API endpoint для авторизации

## Решение

Создана полная система авторизации через API:

### 1. Backend изменения

**Создан `AuthController.ts`:**
- `POST /api/auth/login` - авторизация пользователя
- `POST /api/auth/register` - регистрация нового пользователя
- Поддержка как хешированных паролей (bcrypt), так и открытых (для совместимости)
- Возвращает JWT токен

**Создан `auth.routes.ts`:**
- Маршруты для авторизации (не требуют аутентификации)

**Обновлен `index.ts`:**
- Добавлен маршрут `/api/auth`

**Обновлен `package.json`:**
- Добавлен `bcryptjs` для хеширования паролей
- Добавлен `@types/bcryptjs`

### 2. Frontend изменения

**Обновлен `ApiService.ts`:**
- Добавлен метод `login(email, password)` - авторизация через API
- Добавлен метод `register(userData)` - регистрация через API
- Добавлен метод `logout()` - выход из системы
- Токен сохраняется в `localStorage`

**Обновлен `App.tsx`:**
- `handleLogin` теперь использует `apiService.login()` вместо прямой проверки
- Преобразование роли из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
- Добавлен импорт `apiService`

## Установка изменений

### На сервере:

```bash
cd /var/www/arxant-crm/backend

# Установить новые зависимости
npm install

# Пересобрать backend
npm run build

# Перезапустить backend
pm2 restart arxant-crm-backend
```

### На клиенте:

```bash
cd /var/www/arxant-crm

# Пересобрать frontend
npm run build

# Перезагрузить Nginx
sudo systemctl reload nginx
```

## Проверка работы

1. **Проверьте API авторизации:**
   ```bash
   curl -X POST http://localhost:3001/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"admin@arxant.ru","password":"your-password"}'
   ```

2. **Проверьте в браузере:**
   - Откройте сайт
   - Нажмите "CRM" или "Войти"
   - Введите email и пароль администратора
   - Должен произойти успешный вход

## Важные замечания

1. **Пароли в базе данных:**
   - Новые пользователи будут иметь хешированные пароли
   - Старые пользователи с открытыми паролями все еще будут работать
   - При следующем обновлении пароля он будет захеширован

2. **JWT токены:**
   - Токены хранятся в `localStorage`
   - Срок действия: 7 дней
   - Токен автоматически добавляется в заголовки всех API запросов

3. **Безопасность:**
   - Пароли никогда не возвращаются с сервера
   - Все проверки паролей происходят на сервере
   - Используется bcrypt для хеширования

## Если авторизация все еще не работает

1. **Проверьте логи backend:**
   ```bash
   pm2 logs arxant-crm-backend
   ```

2. **Проверьте консоль браузера:**
   - Откройте DevTools (F12)
   - Посмотрите вкладку Console и Network

3. **Проверьте, что API доступен:**
   ```bash
   curl http://localhost:3001/api/health
   ```

4. **Проверьте переменные окружения:**
   ```bash
   cat /var/www/arxant-crm/backend/.env
   # Должен быть JWT_SECRET
   ```

5. **Проверьте пароль администратора:**
   ```bash
   cd /var/www/arxant-crm/backend
   node list-admins.js
   ```

## Обновление паролей существующих пользователей

Если нужно захешировать пароли существующих пользователей:

```bash
cd /var/www/arxant-crm/backend
node -e "
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function hashPasswords() {
  const users = await prisma.user.findMany();
  for (const user of users) {
    if (!user.password.startsWith('$2')) {
      const hashed = await bcrypt.hash(user.password, 10);
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashed }
      });
      console.log('Hashed password for user:', user.email);
    }
  }
  await prisma.\$disconnect();
}

hashPasswords();
"
```

---

**Версия:** 1.0.0  
**Дата:** 2025-01-XX

