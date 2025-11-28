# 🔧 Инструкция по исправлению синхронизации данных

## 🎯 Проблема

Данные хранятся в `localStorage` на каждом устройстве отдельно, поэтому:
- ❌ Изменения на одном устройстве не видны на другом
- ❌ Данные не синхронизируются между устройствами
- ❌ При очистке кеша браузера данные теряются

## ✅ Решение

Все данные будут храниться в PostgreSQL на сервере и автоматически синхронизироваться между всеми устройствами через API.

## 📦 ЧТО НУЖНО СДЕЛАТЬ

### Шаг 1: Подготовка файлов (на локальном компьютере)

Убедитесь, что у вас есть эти файлы:

1. ✅ `src/hooks/useSyncedStorage.ts` - новый хук для синхронизации
2. ✅ `src/services/DataSyncService.ts` - обновленный сервис
3. ✅ `App.tsx` - обновленный (использует useSyncedStorage)
4. ✅ `fix-sync.sh` - скрипт автоматического исправления
5. ✅ `migrate-to-api.sh` - скрипт миграции данных

**Все эти файлы уже созданы в проекте!**

### Шаг 2: Загрузка файлов на сервер

**Способ 1: Через SCP (рекомендуется)**

```bash
# С локального компьютера
cd /path/to/your/project

# Загрузите файлы
scp src/hooks/useSyncedStorage.ts root@your-server:/var/www/arxant-crm/src/hooks/
scp src/services/DataSyncService.ts root@your-server:/var/www/arxant-crm/src/services/
scp App.tsx root@your-server:/var/www/arxant-crm/
scp fix-sync.sh root@your-server:/var/www/arxant-crm/
scp migrate-to-api.sh root@your-server:/var/www/arxant-crm/
```

**Способ 2: Через SFTP (FileZilla, WinSCP)**

1. Подключитесь к серверу
2. Перейдите в `/var/www/arxant-crm`
3. Загрузите файлы в соответствующие директории

**Способ 3: Через Git**

```bash
# На сервере
cd /var/www/arxant-crm
git pull
```

### Шаг 3: Запуск исправления на сервере

**Подключитесь к серверу:**

```bash
ssh root@your-server
cd /var/www/arxant-crm
```

**Запустите скрипт исправления:**

```bash
# Сделайте скрипт исполняемым
chmod +x fix-sync.sh

# Запустите исправление
./fix-sync.sh
```

Скрипт автоматически:
- ✅ Обновит `App.tsx` для использования `useSyncedStorage`
- ✅ Пересоберет проект
- ✅ Перезапустит backend
- ✅ Перезагрузит Nginx

### Шаг 4: Миграция существующих данных (опционально)

**Если у вас есть данные в localStorage, которые нужно перенести в БД:**

1. **Экспортируйте данные из браузера:**

   Откройте консоль браузера (F12) и выполните:

   ```javascript
   const data = {
       users: JSON.parse(localStorage.getItem('users') || '[]'),
       vehicles: JSON.parse(localStorage.getItem('vehicles') || '[]'),
       workOrders: JSON.parse(localStorage.getItem('workOrders') || '[]'),
       inventory: JSON.parse(localStorage.getItem('inventory') || '[]'),
       services: JSON.parse(localStorage.getItem('services') || '[]')
   };
   const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
   const url = URL.createObjectURL(blob);
   const a = document.createElement('a');
   a.href = url;
   a.download = 'localStorage-export.json';
   a.click();
   ```

2. **Загрузите файл на сервер:**

   ```bash
   scp localStorage-export.json root@your-server:/var/www/arxant-crm/backend/
   ```

3. **Запустите миграцию:**

   ```bash
   ssh root@your-server
   cd /var/www/arxant-crm
   chmod +x migrate-to-api.sh
   ./migrate-to-api.sh
   cd backend
   node migrate-data.js
   ```

### Шаг 5: Проверка работы

1. **Проверьте backend:**
   ```bash
   pm2 status arxant-crm-backend
   curl http://localhost:3001/health
   ```

2. **Проверьте API:**
   ```bash
   curl http://localhost:3001/api/work-orders
   curl http://localhost:3001/api/users
   ```

3. **Проверьте в браузере:**
   - Откройте сайт в двух разных браузерах
   - Создайте заказ-наряд в первом браузере
   - Обновите страницу во втором браузере
   - Заказ-наряд должен появиться! 🎉

4. **Проверьте консоль браузера (F12):**
   - Должны быть запросы к `/api/work-orders`, `/api/users` и т.д.
   - Не должно быть ошибок подключения

## 📋 Чек-лист

- [ ] Файлы загружены на сервер
- [ ] Скрипт `fix-sync.sh` запущен
- [ ] Проект пересобран
- [ ] Backend перезапущен
- [ ] Nginx перезагружен
- [ ] Проверена работа синхронизации в браузере
- [ ] Данные мигрированы (если были)

## 🔍 Что изменилось

### До исправления:
- ❌ `useLocalStorage` - данные только в браузере
- ❌ Нет синхронизации между устройствами
- ❌ Данные теряются при очистке кеша

### После исправления:
- ✅ `useSyncedStorage` - автоматическая синхронизация с API
- ✅ Все данные в PostgreSQL на сервере
- ✅ Изменения видны на всех устройствах
- ✅ localStorage используется как резервная копия

## 🐛 Устранение проблем

### Проблема: useSyncedStorage не найден

```bash
# Проверьте, что файл загружен
ls -la /var/www/arxant-crm/src/hooks/useSyncedStorage.ts

# Если нет, загрузите заново
```

### Проблема: Ошибки компиляции

```bash
# Проверьте импорты
grep "useSyncedStorage" /var/www/arxant-crm/App.tsx

# Пересоберите проект
cd /var/www/arxant-crm
npm run build
```

### Проблема: Данные не синхронизируются

1. Проверьте backend: `pm2 logs arxant-crm-backend`
2. Проверьте API: `curl http://localhost:3001/api/work-orders`
3. Проверьте `.env.production`: `cat /var/www/arxant-crm/.env.production`
4. Проверьте консоль браузера (F12) на ошибки

## 📞 Быстрая справка

```bash
# Статус сервисов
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
- ✅ Проблема решена! 🎉

## 📖 Дополнительная документация

- `QUICK_SYNC_FIX.md` - быстрая инструкция
- `SYNC_FIX_GUIDE.md` - полное руководство
- `MIGRATION_GUIDE.md` - миграция данных
- `FILES_TO_UPLOAD.md` - список файлов

