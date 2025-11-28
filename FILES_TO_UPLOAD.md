# 📦 Файлы для загрузки на сервер

## 🎯 Цель

Исправить синхронизацию данных, чтобы все данные хранились в PostgreSQL на сервере, а не в localStorage на каждом устройстве.

## 📋 Список файлов для загрузки

### 1. Новые файлы (обязательно)

```
src/hooks/useSyncedStorage.ts          ⭐ НОВЫЙ файл
```

### 2. Обновленные файлы (обязательно)

```
src/services/DataSyncService.ts        ← Обновлен
App.tsx                                 ← Обновлен (использует useSyncedStorage)
```

### 3. Скрипты (обязательно)

```
fix-sync.sh                            ← Скрипт автоматического исправления
migrate-to-api.sh                      ← Скрипт миграции данных
```

## 📤 Как загрузить

### Вариант A: Через SCP (командная строка)

```bash
# С локального компьютера
cd /path/to/project

# Создайте директорию hooks если её нет
ssh root@your-server "mkdir -p /var/www/arxant-crm/src/hooks"

# Загрузите файлы
scp src/hooks/useSyncedStorage.ts root@your-server:/var/www/arxant-crm/src/hooks/
scp src/services/DataSyncService.ts root@your-server:/var/www/arxant-crm/src/services/
scp App.tsx root@your-server:/var/www/arxant-crm/
scp fix-sync.sh root@your-server:/var/www/arxant-crm/
scp migrate-to-api.sh root@your-server:/var/www/arxant-crm/
```

### Вариант B: Через SFTP (FileZilla, WinSCP)

1. Подключитесь к серверу через SFTP
2. Перейдите в `/var/www/arxant-crm`
3. Загрузите файлы в соответствующие директории:
   - `src/hooks/useSyncedStorage.ts` → `/var/www/arxant-crm/src/hooks/`
   - `src/services/DataSyncService.ts` → `/var/www/arxant-crm/src/services/`
   - `App.tsx` → `/var/www/arxant-crm/`
   - `fix-sync.sh` → `/var/www/arxant-crm/`
   - `migrate-to-api.sh` → `/var/www/arxant-crm/`

### Вариант C: Через Git

```bash
# На сервере
cd /var/www/arxant-crm
git pull
```

## 🚀 После загрузки

### 1. Запустите скрипт исправления

```bash
ssh root@your-server
cd /var/www/arxant-crm
chmod +x fix-sync.sh
./fix-sync.sh
```

### 2. Если есть данные для миграции

См. `MIGRATION_GUIDE.md` для инструкций по миграции данных из localStorage в БД.

## ✅ Проверка

После загрузки проверьте:

```bash
# На сервере
ls -la /var/www/arxant-crm/src/hooks/useSyncedStorage.ts
ls -la /var/www/arxant-crm/App.tsx
ls -la /var/www/arxant-crm/fix-sync.sh

# Должны быть все файлы
```

## 📝 Структура после загрузки

```
/var/www/arxant-crm/
├── App.tsx                          ← Обновлен
├── src/
│   ├── hooks/
│   │   └── useSyncedStorage.ts      ← НОВЫЙ
│   └── services/
│       └── DataSyncService.ts      ← Обновлен
├── fix-sync.sh                      ← НОВЫЙ
└── migrate-to-api.sh                ← НОВЫЙ
```

## ⚠️ Важно

1. **Права доступа:** Убедитесь, что файлы имеют правильные права:
   ```bash
   chmod +x /var/www/arxant-crm/fix-sync.sh
   chmod +x /var/www/arxant-crm/migrate-to-api.sh
   ```

2. **Резервная копия:** Перед изменениями сделайте бэкап:
   ```bash
   cd /var/www/arxant-crm
   ./backup.sh
   ```

3. **Проверка:** После загрузки проверьте, что все файлы на месте перед запуском скрипта.

