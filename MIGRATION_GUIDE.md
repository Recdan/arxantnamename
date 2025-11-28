# 🔄 Руководство по миграции данных на API (Синхронизация)

## Проблема

Данные хранятся в `localStorage` на каждом устройстве отдельно, поэтому изменения на одном устройстве не видны на другом.

## Решение

Миграция на использование PostgreSQL базы данных через API, чтобы все данные хранились на сервере и синхронизировались между устройствами.

## 📋 Что нужно сделать

### Шаг 1: Обновить код на сервере

Загрузите обновленные файлы на сервер:

**Обязательные файлы для загрузки:**

1. `src/hooks/useSyncedStorage.ts` - новый хук для синхронизации
2. `src/services/ApiService.ts` - сервис для работы с API (уже есть)
3. `src/services/DataSyncService.ts` - обновленный сервис синхронизации
4. `App.tsx` - обновленный файл с использованием useSyncedStorage

### Шаг 2: Экспорт данных из localStorage

**На локальном компьютере (где есть данные):**

1. Откройте сайт в браузере
2. Откройте консоль разработчика (F12)
3. Выполните команду для экспорта данных:

```javascript
// Скопируйте и выполните в консоли браузера
const data = {
    users: JSON.parse(localStorage.getItem('users') || '[]'),
    vehicles: JSON.parse(localStorage.getItem('vehicles') || '[]'),
    workOrders: JSON.parse(localStorage.getItem('workOrders') || '[]'),
    inventory: JSON.parse(localStorage.getItem('inventory') || '[]'),
    services: JSON.parse(localStorage.getItem('services') || '[]')
};

// Скачайте файл
const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = 'localStorage-export.json';
a.click();
```

4. Сохраните файл `localStorage-export.json`

### Шаг 3: Загрузка файлов на сервер

**Загрузите на сервер:**

```bash
# С локального компьютера
scp localStorage-export.json root@your-server:/var/www/arxant-crm/backend/
scp src/hooks/useSyncedStorage.ts root@your-server:/var/www/arxant-crm/src/hooks/
scp src/services/DataSyncService.ts root@your-server:/var/www/arxant-crm/src/services/
scp App.tsx root@your-server:/var/www/arxant-crm/
```

Или используйте SFTP клиент (FileZilla, WinSCP).

### Шаг 4: Запуск миграции данных

**На сервере:**

```bash
cd /var/www/arxant-crm

# Запустите скрипт миграции
chmod +x migrate-to-api.sh
./migrate-to-api.sh

# Или вручную:
cd backend
node migrate-data.js
```

### Шаг 5: Обновление App.tsx

**Важно:** Нужно заменить `useLocalStorage` на `useSyncedStorage` в `App.tsx`.

Найдите в `App.tsx`:

```typescript
const [workOrders, setWorkOrders] = useLocalStorage<WorkOrder[]>('workOrders', initialWorkOrders);
const [users, setUsers] = useLocalStorage<User[]>('users', initialUsers);
const [vehicles, setVehicles] = useLocalStorage<Vehicle[]>('vehicles', initialVehicles);
const [inventory, setInventory] = useLocalStorage<InventoryItem[]>('inventory', initialInventory);
const [services, setServices] = useLocalStorage<Service[]>('services', initialServices);
```

Замените на:

```typescript
import { useSyncedStorage } from './src/hooks/useSyncedStorage';

const [workOrders, setWorkOrders] = useSyncedStorage<WorkOrder>('workOrders', initialWorkOrders, { syncType: 'workOrder' });
const [users, setUsers] = useSyncedStorage<User>('users', initialUsers, { syncType: 'user' });
const [vehicles, setVehicles] = useSyncedStorage<Vehicle>('vehicles', initialVehicles, { syncType: 'vehicle' });
const [inventory, setInventory] = useSyncedStorage<InventoryItem>('inventory', initialInventory, { syncType: 'inventory' });
const [services, setServices] = useSyncedStorage<Service>('services', initialServices, { syncType: 'service' });
```

### Шаг 6: Пересборка и перезапуск

```bash
cd /var/www/arxant-crm

# Пересборка frontend
npm run build

# Перезапуск backend
cd backend
pm2 restart arxant-crm-backend

# Перезагрузка Nginx
sudo systemctl reload nginx
```

## 🔧 Автоматический скрипт исправления

Создан скрипт `fix-sync.sh` для автоматического исправления:

```bash
cd /var/www/arxant-crm
chmod +x fix-sync.sh
./fix-sync.sh
```

Скрипт автоматически:
1. Обновит `App.tsx` для использования `useSyncedStorage`
2. Пересоберет проект
3. Перезапустит сервисы

## ✅ Проверка работы

1. Откройте сайт в двух разных браузерах
2. Создайте заказ-наряд в первом браузере
3. Обновите страницу во втором браузере
4. Заказ-наряд должен появиться! 🎉

## 📝 Структура файлов для загрузки

```
/var/www/arxant-crm/
├── App.tsx                          ← Обновленный (с useSyncedStorage)
├── src/
│   ├── hooks/
│   │   └── useSyncedStorage.ts      ← НОВЫЙ файл
│   └── services/
│       └── DataSyncService.ts       ← Обновленный
├── backend/
│   └── localStorage-export.json     ← Экспортированные данные
└── migrate-to-api.sh                 ← Скрипт миграции
```

## ⚠️ Важные замечания

1. **Резервная копия:** Сделайте бэкап базы данных перед миграцией:
   ```bash
   cd /var/www/arxant-crm
   ./backup.sh
   ```

2. **Пароли пользователей:** После миграции все пользователи будут иметь пароль `changeme`. Обязательно измените пароли!

3. **ID записей:** После миграции ID записей могут измениться (сервер создаст свои ID).

4. **Проверка данных:** После миграции проверьте, что все данные на месте:
   ```bash
   cd /var/www/arxant-crm/backend
   npx prisma studio
   # Откроется на http://localhost:5555
   ```

## 🐛 Устранение проблем

### Проблема: Миграция не запускается

```bash
# Проверьте, что Node.js установлен
node -v

# Проверьте, что Prisma клиент сгенерирован
cd /var/www/arxant-crm/backend
npx prisma generate
```

### Проблема: Ошибки при миграции

1. Проверьте подключение к БД:
   ```bash
   cd /var/www/arxant-crm/backend
   PGPASSWORD='ваш_пароль' psql -h localhost -U arxant_user -d arxant_crm -c "SELECT 1;"
   ```

2. Проверьте формат данных в `localStorage-export.json`

3. Проверьте логи:
   ```bash
   node migrate-data.js 2>&1 | tee migration.log
   ```

### Проблема: Данные не синхронизируются

1. Проверьте, что backend запущен:
   ```bash
   pm2 status arxant-crm-backend
   ```

2. Проверьте API:
   ```bash
   curl http://localhost:3001/health
   ```

3. Проверьте `.env.production`:
   ```bash
   cat /var/www/arxant-crm/.env.production
   # Должно быть: VITE_API_URL=http://your-domain.com/api
   ```

4. Проверьте консоль браузера (F12) на ошибки

## 📞 Поддержка

Если возникли проблемы, проверьте:
- Логи backend: `pm2 logs arxant-crm-backend`
- Логи Nginx: `tail -f /var/log/nginx/arxant-crm-error.log`
- Консоль браузера (F12)

