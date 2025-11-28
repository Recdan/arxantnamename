#!/bin/bash

###############################################################################
# Скрипт исправления синхронизации данных и отображения онлайн пользователей
# Версия: 1.0.0
###############################################################################

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Определяем путь проекта
if [ -z "$1" ]; then
    PROJECT_PATH="/var/www/arxant-crm"
    log_info "Используется путь по умолчанию: $PROJECT_PATH"
else
    PROJECT_PATH="$1"
    log_info "Используется указанный путь: $PROJECT_PATH"
fi

if [ ! -d "$PROJECT_PATH" ]; then
    log_error "Директория проекта не найдена: $PROJECT_PATH"
    exit 1
fi

cd "$PROJECT_PATH"

log_info "Начинаем исправление..."

# 1. Проверка наличия файлов
log_info "Проверка файлов..."
REQUIRED_FILES=(
    "App.tsx"
    "src/services/VisitorTrackingService.ts"
    "src/services/DataSyncService.ts"
    "src/hooks/useSyncedStorage.ts"
)

for file in "${REQUIRED_FILES[@]}"; do
    if [ ! -f "$file" ]; then
        log_error "Файл не найден: $file"
        exit 1
    fi
done

log_success "Все необходимые файлы найдены"

# 2. Пересборка проекта
log_info "Пересборка проекта..."
if [ -f "package.json" ]; then
    npm run build || {
        log_error "Ошибка сборки проекта"
        exit 1
    }
    log_success "Проект пересобран"
else
    log_warning "package.json не найден, пропускаем сборку"
fi

# 3. Перезапуск backend (если установлен)
if [ -d "backend" ] && [ -f "backend/package.json" ]; then
    log_info "Перезапуск backend..."
    if command -v pm2 &> /dev/null && pm2 list | grep -q "arxant-crm-backend"; then
        pm2 restart arxant-crm-backend
        log_success "Backend перезапущен"
    else
        log_warning "PM2 или backend процесс не найден"
    fi
fi

# 4. Перезагрузка Nginx
log_info "Перезагрузка Nginx..."
if systemctl is-active --quiet nginx; then
    systemctl reload nginx
    log_success "Nginx перезагружен"
else
    log_warning "Nginx не запущен"
fi

# 5. Очистка кеша браузера (информация для пользователя)
log_info ""
log_success "Исправление завершено!"
log_info ""
log_warning "ВАЖНО: После применения исправлений:"
log_info "1. Очистите кеш браузера (Ctrl+Shift+Delete или Cmd+Shift+Delete)"
log_info "2. Или откройте сайт в режиме инкогнито"
log_info "3. Проверьте, что данные синхронизируются между устройствами"
log_info "4. Проверьте отображение онлайн пользователей в разделе 'Онлайн пользователи'"
log_info ""
log_info "Если проблемы остались:"
log_info "- Проверьте, что backend API доступен: curl http://localhost:3001/api/health"
log_info "- Проверьте логи backend: pm2 logs arxant-crm-backend"
log_info "- Проверьте консоль браузера (F12) на наличие ошибок"

