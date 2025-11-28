#!/bin/bash

###############################################################################
# Скрипт для исправления базы данных (создание типов и таблиц)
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
cd "$PROJECT_PATH/backend"

log_info "Исправление базы данных..."

# Проверяем наличие .env файла
if [ ! -f ".env" ]; then
    log_error ".env файл не найден!"
    exit 1
fi

# Извлекаем параметры БД из .env
DATABASE_URL=$(grep DATABASE_URL .env | cut -d '=' -f2 | tr -d '"' | tr -d "'")

if [ -z "$DATABASE_URL" ]; then
    log_error "DATABASE_URL не найден в .env файле"
    exit 1
fi

# Парсим DATABASE_URL
# Формат: postgresql://user:password@host:port/database
DB_USER=$(echo $DATABASE_URL | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
DB_PASS=$(echo $DATABASE_URL | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
DB_HOST=$(echo $DATABASE_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
DB_PORT=$(echo $DATABASE_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')

log_info "Подключение к базе данных: $DB_NAME на $DB_HOST:$DB_PORT"

# Проверяем подключение
if ! PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1;" > /dev/null 2>&1; then
    log_error "Не удалось подключиться к базе данных!"
    exit 1
fi

log_success "Подключение к БД успешно"

# Выполняем SQL скрипт
if [ -f "fix-database-types.sql" ]; then
    log_info "Выполнение SQL скрипта для создания типов и таблиц..."
    PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f fix-database-types.sql
    
    if [ $? -eq 0 ]; then
        log_success "SQL скрипт выполнен успешно"
    else
        log_error "Ошибка при выполнении SQL скрипта"
        exit 1
    fi
else
    log_warning "Файл fix-database-types.sql не найден, используем Prisma db push..."
    npx prisma db push --accept-data-loss
fi

# Перегенерируем Prisma клиент
log_info "Генерация Prisma клиента..."
npx prisma generate

log_success "База данных исправлена!"
log_info ""
log_info "Теперь вы можете создать администратора:"
log_info "  node create-admin.js"

