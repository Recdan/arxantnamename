# ⚡ Быстрый запуск CRM Автосервис локально

## 🎯 Для нетерпеливых разработчиков

### 1️⃣ Автоматическая установка (рекомендуется)

**macOS/Linux:**
```bash
chmod +x setup-local.sh
./setup-local.sh
```

**Windows:**
```cmd
setup-local.bat
```

### 2️⃣ Запуск проекта

**macOS/Linux:**
```bash
./start-dev.sh
```

**Windows:**
```cmd
start-dev.bat
```

### 3️⃣ Открыть в браузере

```
http://localhost:3000
```

### 4️⃣ Войти в систему

- **Администратор:** `admin@crm.local` / `admin123`
- **Клиент:** `client@test.local` / `client123`

---

## 🛠️ Ручная установка (если автоматическая не сработала)

### Требования
- Node.js 18+
- PostgreSQL 14+

### Быстрые команды
```bash
# 1. Установка зависимостей
cd backend && npm install
cd ../frontend && npm install

# 2. Настройка БД
createdb crm_autoservice
psql crm_autoservice < database/schema.sql

# 3. Настройка .env
cp .env.example .env
# Отредактируйте DATABASE_URL в .env

# 4. Prisma
cd backend
npx prisma generate
npx prisma db push

# 5. Запуск
npm run dev  # в папке backend
npm run dev  # в папке frontend (новый терминал)
```

---

## 🧪 Тестирование исправлений

### Проверка белого экрана:
1. Откройте консоль браузера (F12)
2. Авторизуйтесь как администратор
3. Проверьте, что НЕТ ошибок:
   - ❌ `serviceSearchRef is not defined`
   - ❌ `vehiclesLoading is not defined`
4. Попробуйте открыть "Калькуляции" → поиск услуг должен работать

### Диагностические страницы:
- `http://localhost:3000/debug.html`
- `http://localhost:3000/white-screen-debug.html`
- `http://localhost:3000/CRITICAL_FIX_v4.3.8.html`

---

## 🆘 Быстрое решение проблем

### Проблема: "База данных не подключается"
```bash
# Проверить статус PostgreSQL
# macOS: brew services list | grep postgresql
# Linux: sudo systemctl status postgresql
# Windows: net start postgresql-x64-14

# Пересоздать БД
dropdb crm_autoservice
createdb crm_autoservice
```

### Проблема: "Порт занят"
```bash
# Найти процесс на порту 3001
lsof -i :3001  # macOS/Linux
netstat -ano | findstr :3001  # Windows

# Убить процесс
kill -9 <PID>  # macOS/Linux
taskkill /PID <PID> /F  # Windows
```

### Проблема: "npm install не работает"
```bash
# Очистить кэш
rm -rf node_modules package-lock.json
npm cache clean --force
npm install
```

---

## 📱 Полезные ссылки

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:3001
- **Prisma Studio:** `cd backend && npx prisma studio`
- **API Health:** http://localhost:3001/health

---

## 🎉 Готово!

Теперь у вас есть полноценная локальная среда для тестирования исправлений белого экрана и других багов без загрузки на VPS каждый раз! 🚀
