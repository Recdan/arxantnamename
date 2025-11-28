#!/bin/bash

# Скрипт для отката к предыдущей версии
# Использование: ./scripts/rollback.sh [backup_file]

set -e

BACKUP_DIR="/var/backups/arxant-crm"
DEPLOY_DIR="/var/www/arxant-crm"

if [ "$EUID" -ne 0 ]; then 
    echo "❌ Пожалуйста, запустите скрипт с правами root (sudo)"
    exit 1
fi

# Выбор бэкапа
if [ -z "$1" ]; then
    echo "📦 Доступные бэкапы:"
    ls -lt "$BACKUP_DIR"/*.tar.gz | head -5
    read -p "Введите имя файла бэкапа: " BACKUP_FILE
else
    BACKUP_FILE="$1"
fi

if [ ! -f "$BACKUP_DIR/$BACKUP_FILE" ]; then
    echo "❌ Файл бэкапа не найден: $BACKUP_DIR/$BACKUP_FILE"
    exit 1
fi

echo "🔄 Откат к бэкапу: $BACKUP_FILE"

# Остановка сервисов
echo "🛑 Остановка сервисов..."
systemctl stop arxant-backend || true
pm2 stop arxant-backend || true

# Восстановление из бэкапа
echo "📦 Восстановление из бэкапа..."
rm -rf "$DEPLOY_DIR"/*
tar -xzf "$BACKUP_DIR/$BACKUP_FILE" -C "$DEPLOY_DIR"

# Перезапуск сервисов
echo "🔄 Перезапуск сервисов..."
cd "$DEPLOY_DIR/backend"
pm2 restart arxant-backend || pm2 start dist/index.js --name arxant-backend

echo "✅ Откат завершен!"

