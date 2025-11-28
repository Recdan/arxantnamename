# 🔧 Полное руководство по исправлению синхронизации данных

## 🎯 Цель

Исправить проблему, когда данные хранятся в `localStorage` на каждом устройстве отдельно, и сделать так, чтобы все данные хранились в PostgreSQL на сервере и синхронизировались между всеми устройствами.

## 📦 Шаг 1: Подготовка файлов для загрузки

### Файлы, которые нужно загрузить на сервер:

1. **`src/hooks/useSyncedStorage.ts`** ⭐ НОВЫЙ файл
2. **`src/services/DataSyncService.ts`** (обновленный)
3. **`App.tsx`** (обновленный)
4. **`migrate-to-api.sh`** (скрипт миграции)
5. **`fix-sync.sh`** (скрипт автоматического исправления)

### Как загрузить:

**Вариант A: Через SCP**

```bash
# С локального компьютера
cd /path/to/project

scp src/hooks/useSyncedStorage.ts root@your-server:/var/www/arxant-crm/src/hooks/
scp src/services/DataSyncService.ts root@your-server:/var/www/arxant-crm/src/services/
scp App.tsx root@your-server:/var/www/arxant-crm/
scp migrate-to-api.sh root@your-server:/var/www/arxant-crm/
scp fix-sync.sh root@your-server:/var/www/arxant-crm/
```

**Вариант B: Через SFTP (FileZilla, WinSCP)**

Загрузите файлы в соответствующие директории на сервере.

**Вариант C: Через Git**

```bash
# На сервере
cd /var/www/arxant-crm
git pull
```

## 📤 Шаг 2: Экспорт данных из localStorage

**На компьютере, где есть данные в браузере:**

1. Откройте сайт в браузере
2. Нажмите F12 (открыть консоль разработчика)
3. Вставьте и выполните этот код:

```javascript
// Экспорт всех данных из localStorage
const exportData = {
    users: JSON.parse(localStorage.getItem('users') || '[]'),
    vehicles: JSON.parse(localStorage.getItem('vehicles') || '[]'),
    workOrders: JSON.parse(localStorage.getItem('workOrders') || '[]'),
    inventory: JSON.parse(localStorage.getItem('inventory') || '[]'),
    services: JSON.parse(localStorage.getItem('services') || '[]')
};

// Создание и скачивание файла
const dataStr = JSON.stringify(exportData, null, 2);
const dataBlob = new Blob([dataStr], { type: 'application/json' });
const url = URL.createObjectURL(dataBlob);
const link = document.createElement('a');
link.href = url;
link.download = 'localStorage-export.json';
document.body.appendChild(link);
link.click();
document.body.removeChild(link);
URL.revokeObjectURL(url);

console.log('✅ Данные экспортированы! Файл localStorage-export.json скачан.');
```

4. Сохраните файл `localStorage-export.json`

5. Загрузите файл на сервер:

```bash
scp localStorage-export.json root@your-server:/var/www/arxant-crm/backend/
```

## 🚀 Шаг 3: Запуск исправления на сервере

**Подключитесь к серверу:**

```bash
ssh root@your-server
cd /var/www/arxant-crm
```

### Вариант A: Автоматическое исправление (рекомендуется)

```bash
# Сделайте скрипты исполняемыми
chmod +x fix-sync.sh migrate-to-api.sh

# Запустите автоматическое исправление
./fix-sync.sh
```

Скрипт автоматически:
- ✅ Обновит `App.tsx` для использования `useSyncedStorage`
- ✅ Пересоберет проект
- ✅ Перезапустит сервисы

### Вариант B: Ручное исправление

Если автоматический скрипт не работает, выполните вручную:

```bash
# 1. Убедитесь, что файлы загружены
ls -la src/hooks/useSyncedStorage.ts
ls -la App.tsx

# 2. Проверьте, что useSyncedStorage импортирован в App.tsx
grep "useSyncedStorage" App.tsx

# 3. Если нет, добавьте импорт вручную
# Откройте App.tsx и добавьте после других импортов:
# import { useSyncedStorage } from './src/hooks/useSyncedStorage';

# 4. Замените useLocalStorage на useSyncedStorage
# См. инструкции в MIGRATION_GUIDE.md

# 5. Пересоберите проект
npm run build

# 6. Перезапустите backend
cd backend
pm2 restart arxant-crm-backend

# 7. Перезагрузите Nginx
sudo systemctl reload nginx
```

## 📊 Шаг 4: Миграция существующих данных

**Если у вас есть данные в localStorage, которые нужно перенести в БД:**

```bash
cd /var/www/arxant-crm

# Убедитесь, что файл с данными на месте
ls -la backend/localStorage-export.json

# Запустите миграцию
cd backend
node migrate-data.js
```

**Важно:** 
- Перед миграцией сделайте бэкап БД: `cd /var/www/arxant-crm && ./backup.sh`
- После миграции измените пароли пользователей (все будут иметь пароль `changeme`)

## ✅ Шаг 5: Проверка работы

1. **Проверьте backend:**
   ```bash
   pm2 status arxant-crm-backend
   curl http://localhost:3001/health
   ```

2. **Проверьте API endpoints:**
   ```bash
   curl http://localhost:3001/api/work-orders
   curl http://localhost:3001/api/users
   ```

3. **Проверьте в браузере:**
   - Откройте сайт в двух разных браузерах
   - Создайте заказ-наряд в первом
   - Обновите страницу во втором
   - Заказ-наряд должен появиться! 🎉

4. **Проверьте консоль браузера (F12):**
   - Не должно быть ошибок подключения к API
   - Должны быть запросы к `/api/work-orders`, `/api/users` и т.д.

## 🔍 Что изменилось

### До исправления:
- ❌ Данные хранились в `localStorage` на каждом устройстве
- ❌ Изменения на одном устройстве не видны на другом
- ❌ Использовался `useLocalStorage` хук

### После исправления:
- ✅ Данные хранятся в PostgreSQL на сервере
- ✅ Все изменения синхронизируются через API
- ✅ Используется `useSyncedStorage` хук (автоматическая синхронизация)
- ✅ localStorage используется только как резервная копия

## 📝 Структура файлов на сервере

После загрузки структура должна быть такой:

```
/var/www/arxant-crm/
├── App.tsx                          ← Обновлен (использует useSyncedStorage)
├── src/
│   ├── hooks/
│   │   └── useSyncedStorage.ts      ← НОВЫЙ файл
│   └── services/
│       ├── ApiService.ts            ← Уже есть
│       └── DataSyncService.ts      ← Обновлен
├── backend/
│   ├── localStorage-export.json     ← Экспортированные данные (если есть)
│   └── migrate-data.js              ← Скрипт миграции (создается автоматически)
├── migrate-to-api.sh                ← Скрипт создания migrate-data.js
└── fix-sync.sh                      ← Скрипт автоматического исправления
```

## ⚠️ Важные замечания

1. **Резервная копия:** Обязательно сделайте бэкап перед изменениями:
   ```bash
   cd /var/www/arxant-crm
   ./backup.sh
   ```

2. **Пароли:** После миграции все пользователи будут иметь пароль `changeme`. Измените их!

3. **ID записей:** После миграции ID могут измениться (сервер создаст свои ID).

4. **Проверка данных:** После миграции проверьте данные:
   ```bash
   cd /var/www/arxant-crm/backend
   npx prisma studio
   # Откроется на http://localhost:5555
   ```

## 🐛 Устранение проблем

### Проблема: useSyncedStorage не найден

```bash
# Проверьте, что файл загружен
ls -la src/hooks/useSyncedStorage.ts

# Если нет, загрузите заново
```

### Проблема: Ошибки компиляции

```bash
# Проверьте импорты в App.tsx
grep "useSyncedStorage" App.tsx

# Проверьте наличие файла
ls -la src/hooks/useSyncedStorage.ts
```

### Проблема: Данные не синхронизируются

1. Проверьте backend:
   ```bash
   pm2 logs arxant-crm-backend
   ```

2. Проверьте API:
   ```bash
   curl http://localhost:3001/api/work-orders
   ```

3. Проверьте `.env.production`:
   ```bash
   cat .env.production
   # Должно быть: VITE_API_URL=http://your-domain.com/api
   ```

4. Проверьте консоль браузера (F12) на ошибки

### Проблема: Миграция не работает

```bash
# Проверьте подключение к БД
cd /var/www/arxant-crm/backend
PGPASSWORD='ваш_пароль' psql -h localhost -U arxant_user -d arxant_crm -c "SELECT 1;"

# Проверьте файл с данными
cat localStorage-export.json | head -20
```

## 📞 Быстрая справка

```bash
# Проверка статуса
pm2 status
systemctl status nginx
systemctl status postgresql

# Логи
pm2 logs arxant-crm-backend
tail -f /var/log/nginx/arxant-crm-error.log

# Перезапуск
pm2 restart arxant-crm-backend
sudo systemctl reload nginx

# Проверка API
curl http://localhost:3001/health
curl http://localhost:3001/api/work-orders
```

## ✅ Готово!

После выполнения всех шагов:
- ✅ Данные хранятся в PostgreSQL на сервере
- ✅ Все изменения синхронизируются автоматически
- ✅ Изменения на одном устройстве видны на всех устройствах
- ✅ localStorage используется только как резервная копия

🎉 **Проблема решена!**

