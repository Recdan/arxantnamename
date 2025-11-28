#!/bin/bash

###############################################################################
# 🔧 СКРИПТ ДЛЯ ИСПРАВЛЕНИЯ ПРОБЛЕМ С АВТОРИЗАЦИЕЙ И РЕГИСТРАЦИЕЙ
# Проверяет и исправляет все возможные проблемы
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

log_step() {
    echo -e "\n${BLUE}═══════════════════════════════════════════════════════════${NC}"
    echo -e "${BLUE}  $1${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}\n"
}

# Проверка наличия .env файла
log_step "Проверка конфигурации окружения"

if [ ! -f ".env" ]; then
    log_error "Файл .env не найден!"
    log_info "Создайте файл .env с необходимыми переменными:"
    log_info "  DATABASE_URL=postgresql://user:password@localhost:5432/dbname"
    log_info "  JWT_SECRET=your-secret-key"
    log_info "  PORT=3001"
    log_info "  CORS_ORIGIN=http://your-domain.com"
    exit 1
fi

log_success "Файл .env найден"

# Проверка переменных окружения
log_info "Проверка переменных окружения..."

if ! grep -q "^DATABASE_URL=" .env; then
    log_error "DATABASE_URL не найден в .env"
    exit 1
fi

if ! grep -q "^JWT_SECRET=" .env; then
    log_warning "JWT_SECRET не найден в .env, будет использован дефолтный"
    echo "JWT_SECRET=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-64)" >> .env
    log_success "JWT_SECRET добавлен в .env"
fi

if ! grep -q "^CORS_ORIGIN=" .env && ! grep -q "^FRONTEND_URL=" .env; then
    log_warning "CORS_ORIGIN или FRONTEND_URL не найдены в .env"
    log_info "Добавьте одну из этих переменных для правильной работы CORS"
fi

# Добавляем DISABLE_REDIS если его нет (по умолчанию отключаем Redis)
if ! grep -q "^DISABLE_REDIS=" .env; then
    log_info "Добавление DISABLE_REDIS=true (Redis не обязателен для работы)"
    echo "DISABLE_REDIS=true" >> .env
    log_success "DISABLE_REDIS добавлен в .env"
fi

log_success "Переменные окружения проверены"

# Проверка подключения к БД
log_step "Проверка подключения к базе данных"

DATABASE_URL=$(grep "^DATABASE_URL=" .env | cut -d'=' -f2- | tr -d '"')
if [ -z "$DATABASE_URL" ]; then
    log_error "Не удалось извлечь DATABASE_URL из .env"
    exit 1
fi

log_info "Проверка подключения к БД..."
# Загружаем переменные окружения
export $(grep -v '^#' .env | xargs)
# Проверяем подключение через Prisma
if npx prisma db pull > /dev/null 2>&1; then
    log_success "Подключение к БД работает"
else
    log_error "Не удалось подключиться к БД"
    log_info "Проверьте DATABASE_URL в .env файле"
    log_info "Попробуйте подключиться вручную: psql \$DATABASE_URL"
    exit 1
fi

# Проверка наличия таблицы User
log_step "Проверка схемы базы данных"

log_info "Проверка наличия таблицы User..."
# Проверяем через Prisma Studio или прямой запрос
TABLE_EXISTS=$(npx prisma db execute --stdin <<< "SELECT 1 FROM \"User\" LIMIT 1;" 2>/dev/null | grep -c "1" || echo "0")

if [ "$TABLE_EXISTS" = "0" ]; then
    log_warning "Таблица User не найдена, создаем схему..."
    npx prisma db push --accept-data-loss --skip-generate || {
        log_error "Не удалось создать схему БД"
        exit 1
    }
    npx prisma generate || {
        log_error "Не удалось сгенерировать Prisma клиент"
        exit 1
    }
    log_success "Схема БД создана"
else
    log_success "Таблица User существует"
fi

# Проверка структуры таблицы User
log_info "Проверка структуры таблицы User..."
REQUIRED_COLUMNS=("id" "email" "password" "role" "isActive")
MISSING_COLUMNS=()

# Проверяем структуру через Prisma db push (он покажет, что нужно обновить)
for column in "${REQUIRED_COLUMNS[@]}"; do
    # Пытаемся выполнить простой запрос с этой колонкой
    if npx prisma db execute --stdin <<< "SELECT \"$column\" FROM \"User\" LIMIT 1;" > /dev/null 2>&1; then
        log_success "Колонка $column существует"
    else
        MISSING_COLUMNS+=("$column")
    fi
done

if [ ${#MISSING_COLUMNS[@]} -gt 0 ]; then
    log_warning "Отсутствуют колонки: ${MISSING_COLUMNS[*]}"
    log_info "Применяем миграции..."
    npx prisma db push --accept-data-loss --skip-generate || {
        log_error "Не удалось обновить схему БД"
        exit 1
    }
    npx prisma generate || {
        log_error "Не удалось сгенерировать Prisma клиент"
        exit 1
    }
    log_success "Схема БД обновлена"
else
    log_success "Все необходимые колонки присутствуют"
fi

# Проверка зависимостей
log_step "Проверка зависимостей"

log_info "Проверка установленных пакетов..."
REQUIRED_PACKAGES=("bcryptjs" "jsonwebtoken" "@prisma/client" "express" "cors")

for package in "${REQUIRED_PACKAGES[@]}"; do
    if npm list "$package" > /dev/null 2>&1; then
        log_success "Пакет $package установлен"
    else
        log_warning "Пакет $package не найден, устанавливаем..."
        npm install "$package" || {
            log_error "Не удалось установить $package"
            exit 1
        }
    fi
done

# Генерация Prisma клиента
log_step "Генерация Prisma клиента"

log_info "Генерация Prisma клиента..."
npx prisma generate || {
    log_error "Не удалось сгенерировать Prisma клиент"
    exit 1
}

log_success "Prisma клиент сгенерирован"

# Проверка сборки
log_step "Проверка сборки проекта"

log_info "Компиляция TypeScript..."
npm run build || {
    log_error "Не удалось собрать проект"
    exit 1
}

log_success "Проект собран успешно"

# Финальная проверка
log_step "Финальная проверка"

log_info "Проверка наличия всех необходимых файлов..."
REQUIRED_FILES=("dist/index.js" "prisma/schema.prisma" ".env")

for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$file" ]; then
        log_success "Файл $file найден"
    else
        log_error "Файл $file не найден"
        exit 1
    fi
done

log_success "✅ Все проверки пройдены успешно!"
log_info ""
log_info "Следующие шаги:"
log_info "  1. Убедитесь, что backend запущен: npm start"
log_info "  2. Проверьте health endpoint: curl http://localhost:3001/health"
log_info "  3. Попробуйте авторизацию через API"
log_info ""
log_info "Если проблемы остались, проверьте логи backend:"
log_info "  journalctl -u arxant-crm-backend -f"

