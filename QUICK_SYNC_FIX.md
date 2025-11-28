# ⚡ Быстрое исправление синхронизации (5 минут)

## 🎯 Проблема

Данные хранятся в `localStorage` на каждом устройстве, поэтому изменения не синхронизируются.

## ✅ Решение

Загрузите файлы на сервер и запустите скрипт исправления.

## 📦 Шаг 1: Загрузите файлы на сервер

**Обязательные файлы:**

1. `src/hooks/useSyncedStorage.ts` ⭐ НОВЫЙ
2. `src/services/DataSyncService.ts` (обновленный)
3. `App.tsx` (обновленный)
4. `fix-sync.sh` (скрипт исправления)

**Команда для загрузки:**

```bash
# С локального компьютера
scp src/hooks/useSyncedStorage.ts root@your-server:/var/www/arxant-crm/src/hooks/
scp src/services/DataSyncService.ts root@your-server:/var/www/arxant-crm/src/services/
scp App.tsx root@your-server:/var/www/arxant-crm/
scp fix-sync.sh root@your-server:/var/www/arxant-crm/
```

## 🚀 Шаг 2: Запустите исправление

**На сервере:**

```bash
ssh root@your-server
cd /var/www/arxant-crm
chmod +x fix-sync.sh
./fix-sync.sh
```

Скрипт автоматически:
- ✅ Обновит App.tsx
- ✅ Пересоберет проект
- ✅ Перезапустит сервисы

## ✅ Шаг 3: Проверьте работу

1. Откройте сайт в двух браузерах
2. Создайте заказ-наряд в первом
3. Обновите страницу во втором
4. Данные должны синхронизироваться! 🎉

## 📖 Подробная инструкция

См. `SYNC_FIX_GUIDE.md` для полной документации.

## ⚠️ Важно

Если у вас есть данные в localStorage, которые нужно перенести в БД, см. `MIGRATION_GUIDE.md`.

