#!/bin/bash

# Скрипт для деплоя на сервер
# Использование: ./scripts/deploy.sh [environment]

set -e

ENVIRONMENT=${1:-production}
DEPLOY_DIR="/var/www/arxant-crm"
BACKUP_DIR="/var/backups/arxant-crm"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

echo "🚀 Начало деплоя для окружения: $ENVIRONMENT"

# Проверка прав
if [ "$EUID" -ne 0 ]; then 
    echo "❌ Пожалуйста, запустите скрипт с правами root (sudo)"
    exit 1
fi

# Создание директорий
mkdir -p "$DEPLOY_DIR"
mkdir -p "$BACKUP_DIR"

# Бэкап текущей версии
if [ -d "$DEPLOY_DIR/backend" ]; then
    echo "📦 Создание бэкапа..."
    tar -czf "$BACKUP_DIR/backup_$TIMESTAMP.tar.gz" -C "$DEPLOY_DIR" .
fi

# Остановка сервисов
echo "🛑 Остановка сервисов..."
systemctl stop arxant-backend || true
systemctl stop arxant-frontend || true
pm2 stop arxant-backend || true
pm2 stop arxant-frontend || true

# Копирование файлов (предполагается, что файлы уже загружены в /tmp/deploy)
if [ -d "/tmp/deploy" ]; then
    echo "📂 Копирование файлов..."
    cp -r /tmp/deploy/* "$DEPLOY_DIR/"
else
    echo "⚠️ Директория /tmp/deploy не найдена. Пропускаем копирование."
fi

# Установка зависимостей бэкенда
if [ -d "$DEPLOY_DIR/backend" ]; then
    echo "📦 Установка зависимостей бэкенда..."
    cd "$DEPLOY_DIR/backend"
    npm ci --only=production
    
    # Генерация Prisma Client
    echo "🔧 Генерация Prisma Client..."
    npx prisma generate
    
    # Применение миграций
    echo "🗄️ Применение миграций..."
    npx prisma migrate deploy || echo "⚠️ Миграции не применены"
fi

# Перезапуск сервисов
echo "🔄 Перезапуск сервисов..."

# Backend через PM2
if command -v pm2 &> /dev/null; then
    cd "$DEPLOY_DIR/backend"
    pm2 restart arxant-backend || pm2 start dist/index.js --name arxant-backend
    pm2 save
fi

# Frontend через Nginx
if command -v nginx &> /dev/null; then
    systemctl reload nginx || systemctl restart nginx
fi

# Проверка здоровья
echo "🏥 Проверка здоровья сервисов..."
sleep 5

if curl -f http://localhost:3001/health > /dev/null 2>&1; then
    echo "✅ Backend здоров"
else
    echo "❌ Backend не отвечает"
    exit 1
fi

if curl -f http://localhost/health > /dev/null 2>&1; then
    echo "✅ Frontend здоров"
else
    echo "⚠️ Frontend не отвечает (возможно, не настроен)"
fi

echo "✅ Деплой завершен успешно!"
echo "📝 Бэкап сохранен в: $BACKUP_DIR/backup_$TIMESTAMP.tar.gz"

