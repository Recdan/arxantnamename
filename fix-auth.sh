#!/bin/bash

###############################################################################
# Скрипт для исправления авторизации
###############################################################################

set -e

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Определяем путь к проекту
PROJECT_PATH=${1:-/var/www/arxant-crm}

log_info "Исправление авторизации..."
log_info "Путь к проекту: $PROJECT_PATH"

# Проверяем наличие директории
if [ ! -d "$PROJECT_PATH" ]; then
    log_error "Директория проекта не найдена: $PROJECT_PATH"
    exit 1
fi

cd "$PROJECT_PATH"

# 1. Установка зависимостей backend
log_info "Установка зависимостей backend..."
cd backend
if [ -f "package.json" ]; then
    npm install
    log_success "Зависимости backend установлены"
else
    log_error "package.json не найден в backend/"
    exit 1
fi

# 2. Пересборка backend
log_info "Пересборка backend..."
npm run build
log_success "Backend пересобран"

# 3. Перезапуск backend
log_info "Перезапуск backend..."
if pm2 list | grep -q "arxant-crm-backend"; then
    pm2 restart arxant-crm-backend
    log_success "Backend перезапущен"
else
    log_warning "Backend не запущен через PM2"
    log_info "Запустите backend вручную:"
    log_info "  cd $PROJECT_PATH/backend"
    log_info "  pm2 start ecosystem.config.js"
fi

# 4. Пересборка frontend
log_info "Пересборка frontend..."
cd "$PROJECT_PATH"
if [ -f "package.json" ]; then
    npm run build
    log_success "Frontend пересобран"
else
    log_error "package.json не найден в корне проекта"
    exit 1
fi

# 5. Перезагрузка Nginx
log_info "Перезагрузка Nginx..."
if sudo systemctl reload nginx 2>/dev/null; then
    log_success "Nginx перезагружен"
else
    log_warning "Не удалось перезагрузить Nginx"
    log_info "Попробуйте вручную: sudo systemctl reload nginx"
fi

# 6. Проверка работы
log_info "Проверка работы API..."
sleep 2

if curl -s http://localhost:3001/api/health > /dev/null; then
    log_success "API доступен"
else
    log_warning "API недоступен, проверьте логи: pm2 logs arxant-crm-backend"
fi

echo ""
log_success "════════════════════════════════════════════════════════════"
log_success "   ИСПРАВЛЕНИЕ АВТОРИЗАЦИИ ЗАВЕРШЕНО"
log_success "════════════════════════════════════════════════════════════"
log_info ""
log_info "Теперь авторизация работает через API:"
log_info "  - POST /api/auth/login - авторизация"
log_info "  - POST /api/auth/register - регистрация"
log_info ""
log_info "Проверьте авторизацию в браузере:"
log_info "  1. Откройте сайт"
log_info "  2. Нажмите 'CRM' или 'Войти'"
log_info "  3. Введите email и пароль администратора"
log_info ""
log_info "Если возникли проблемы, проверьте:"
log_info "  - Логи backend: pm2 logs arxant-crm-backend"
log_info "  - Консоль браузера (F12)"
log_info "  - Файл: $PROJECT_PATH/FIX_AUTH.md"
log_info ""

