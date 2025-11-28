# 💻 Локальная установка CRM Автосервис для разработки

## 🎯 Цель
Настройка полноценной среды разработки на локальном компьютере для тестирования изменений без загрузки на VPS.

## 📋 Требования

### Системные требования
- **OS:** Windows 10/11, macOS, или Linux
- **RAM:** Минимум 8GB (рекомендуется 16GB)
- **Свободное место:** 5GB

### Необходимое ПО
1. **Node.js** (версия 18 или выше)
2. **PostgreSQL** (версия 14 или выше)
3. **Git**
4. **Редактор кода** (VS Code рекомендуется)

## 🚀 Пошаговая установка

### Шаг 1: Установка Node.js

**Windows/macOS:**
1. Скачайте с [nodejs.org](https://nodejs.org/)
2. Установите LTS версию
3. Проверьте установку:
```bash
node --version
npm --version
```

**Linux (Ubuntu/Debian):**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### Шаг 2: Установка PostgreSQL

**Windows:**
1. Скачайте с [postgresql.org](https://www.postgresql.org/download/windows/)
2. Установите с настройками по умолчанию
3. Запомните пароль для пользователя `postgres`

**macOS:**
```bash
# Используя Homebrew
brew install postgresql@14
brew services start postgresql@14
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### Шаг 3: Настройка базы данных

1. **Подключитесь к PostgreSQL:**
```bash
# Windows/Linux
psql -U postgres

# macOS (если используете Homebrew)
psql postgres
```

2. **Создайте базу данных и пользователя:**
```sql
-- Создаем базу данных
CREATE DATABASE crm_autoservice;

-- Создаем пользователя (замените пароль на свой)
CREATE USER crm_user WITH PASSWORD 'your_secure_password';

-- Даем права пользователю
GRANT ALL PRIVILEGES ON DATABASE crm_autoservice TO crm_user;
GRANT ALL ON SCHEMA public TO crm_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO crm_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO crm_user;

-- Выходим
\q
```

### Шаг 4: Клонирование и настройка проекта

1. **Клонируйте проект:**
```bash
git clone <ваш-репозиторий-url>
cd архант-автосервис
```

2. **Создайте файл .env в корне проекта:**
```bash
# Создайте файл .env
touch .env
```

3. **Настройте .env файл:**
```env
# База данных
DATABASE_URL="postgresql://crm_user:your_secure_password@localhost:5432/crm_autoservice"

# JWT секрет (сгенерируйте случайную строку)
JWT_SECRET="your-super-secret-jwt-key-here-make-it-long-and-random"

# Порты
BACKEND_PORT=3001
FRONTEND_PORT=3000

# Режим разработки
NODE_ENV=development

# CORS настройки для локальной разработки
CORS_ORIGIN="http://localhost:3000"

# Логирование
LOG_LEVEL=debug
```

### Шаг 5: Установка зависимостей

1. **Backend зависимости:**
```bash
cd backend
npm install
```

2. **Frontend зависимости:**
```bash
cd ../frontend
npm install
```

### Шаг 6: Настройка базы данных

1. **Вернитесь в папку backend:**
```bash
cd ../backend
```

2. **Примените миграции Prisma:**
```bash
# Генерируем Prisma клиент
npx prisma generate

# Применяем миграции
npx prisma db push

# Или используйте миграции из папки database
```

3. **Примените SQL миграции (если есть):**
```bash
# Подключитесь к базе данных
psql -U crm_user -d crm_autoservice -h localhost

# Примените миграции по порядку
\i ../database/migrations/001_initial_schema.sql
\i ../database/migrations/002_add_notifications.sql
\i ../database/migrations/003_add_applications.sql
\i ../database/migrations/004_add_calculations.sql
\i ../database/migrations/005_add_invoices.sql
\i ../database/migrations/006_add_reviews.sql
\i ../database/migrations/007_add_notes.sql
\i ../database/migrations/008_add_cash_register.sql
\i ../database/migrations/009_add_visitor_sessions.sql
\i ../database/migrations/010_add_userid_to_notifications.sql
\i ../database/migrations/011_add_invoice_services_and_parts.sql

# Выйдите из psql
\q
```

### Шаг 7: Создание тестовых данных

1. **Создайте файл seed.js в папке backend:**
```javascript
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  // Создаем администратора
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@crm.local' },
    update: {},
    create: {
      name: 'Администратор',
      email: 'admin@crm.local',
      password: hashedPassword,
      role: 'admin',
      position: 'Администратор',
      phone: '+7 (999) 123-45-67'
    }
  });

  // Создаем тестового клиента
  const client = await prisma.user.upsert({
    where: { email: 'client@test.local' },
    update: {},
    create: {
      name: 'Тестовый Клиент',
      email: 'client@test.local',
      password: await bcrypt.hash('client123', 10),
      role: 'client',
      phone: '+7 (999) 987-65-43',
      address: 'г. Тест, ул. Тестовая, д. 1'
    }
  });

  // Создаем тестовое авто
  const vehicle = await prisma.vehicle.create({
    data: {
      clientId: client.id,
      brand: 'Toyota',
      model: 'Camry',
      year: 2020,
      licensePlate: 'А123БВ777',
      vin: '1HGBH41JXMN109186',
      engineNumber: 'TEST123456',
      bodyNumber: 'BODY123456',
      color: 'Белый'
    }
  });

  // Создаем тестовые услуги
  const services = await Promise.all([
    prisma.service.create({
      data: {
        name: 'Замена масла',
        code: 'OIL_CHANGE',
        description: 'Замена моторного масла и фильтра',
        price: 2500,
        standardHours: 1
      }
    }),
    prisma.service.create({
      data: {
        name: 'Диагностика двигателя',
        code: 'ENGINE_DIAG',
        description: 'Компьютерная диагностика двигателя',
        price: 1500,
        standardHours: 0.5
      }
    })
  ]);

  // Создаем тестовые запчасти
  const parts = await Promise.all([
    prisma.inventoryItem.create({
      data: {
        name: 'Масло моторное 5W-30',
        code: 'OIL_5W30',
        description: 'Синтетическое моторное масло',
        quantity: 50,
        price: 800,
        supplier: 'Тест Поставщик'
      }
    }),
    prisma.inventoryItem.create({
      data: {
        name: 'Фильтр масляный',
        code: 'OIL_FILTER',
        description: 'Масляный фильтр для Toyota',
        quantity: 25,
        price: 350,
        supplier: 'Тест Поставщик'
      }
    })
  ]);

  console.log('✅ Тестовые данные созданы:');
  console.log('👤 Администратор: admin@crm.local / admin123');
  console.log('👤 Клиент: client@test.local / client123');
  console.log('🚗 Авто:', vehicle.brand, vehicle.model, vehicle.licensePlate);
  console.log('🔧 Услуги:', services.length);
  console.log('📦 Запчасти:', parts.length);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

2. **Запустите создание тестовых данных:**
```bash
node seed.js
```

### Шаг 8: Запуск проекта

1. **Запустите backend (в папке backend):**
```bash
npm run dev
# или
npm start
```

2. **Запустите frontend (в новом терминале, в папке frontend):**
```bash
npm run dev
# или
npm start
```

3. **Откройте браузер:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

## 🧪 Тестирование

### Данные для входа:
- **Администратор:** admin@crm.local / admin123
- **Клиент:** client@test.local / client123

### Проверка функционала:
1. ✅ Авторизация администратора
2. ✅ Просмотр заказ-нарядов
3. ✅ Создание нового заказ-наряда
4. ✅ Работа с клиентами и автомобилями
5. ✅ Калькуляции (проверьте поиск услуг!)
6. ✅ Счета
7. ✅ Авторизация клиента и личный кабинет

## 🔧 Полезные команды для разработки

### Prisma команды:
```bash
# Просмотр базы данных в браузере
npx prisma studio

# Сброс базы данных
npx prisma db push --force-reset

# Генерация нового клиента после изменения схемы
npx prisma generate
```

### Отладка:
```bash
# Просмотр логов backend
cd backend && npm run dev

# Просмотр логов frontend
cd frontend && npm run dev

# Проверка подключения к БД
psql -U crm_user -d crm_autoservice -h localhost -c "SELECT COUNT(*) FROM users;"
```

### Сборка для продакшена:
```bash
# Frontend
cd frontend && npm run build

# Backend (если нужно)
cd backend && npm run build
```

## 🐛 Отладка ошибок

### Проблемы с базой данных:
```bash
# Проверка статуса PostgreSQL
# Windows
net start postgresql-x64-14

# macOS
brew services list | grep postgresql

# Linux
sudo systemctl status postgresql
```

### Проблемы с портами:
```bash
# Проверка занятых портов
# Windows
netstat -an | findstr :3001

# macOS/Linux
lsof -i :3001
```

### Очистка и переустановка:
```bash
# Очистка node_modules
rm -rf node_modules package-lock.json
npm install

# Очистка кэша npm
npm cache clean --force
```

## 📁 Структура проекта для разработки

```
архант-автосервис/
├── backend/                 # Backend API
│   ├── src/
│   ├── prisma/
│   ├── package.json
│   └── .env
├── frontend/               # Frontend React
│   ├── src/
│   ├── public/
│   └── package.json
├── database/              # SQL миграции
│   └── migrations/
├── .env                   # Основные переменные окружения
├── seed.js               # Скрипт создания тестовых данных
└── LOCAL_DEVELOPMENT_SETUP.md
```

## 🎉 Готово!

Теперь у вас есть полноценная локальная среда разработки. Вы можете:

1. ✅ Тестировать изменения локально
2. ✅ Отлаживать ошибки в реальном времени
3. ✅ Работать с полной базой данных
4. ✅ Не загружать каждое изменение на VPS
5. ✅ Использовать инструменты разработчика

### Рабочий процесс:
1. Внесите изменения в код
2. Протестируйте локально
3. Убедитесь, что все работает
4. Загрузите на VPS только готовые изменения

**Удачной разработки! 🚀**
