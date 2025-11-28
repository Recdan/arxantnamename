#!/bin/bash

###############################################################################
# 🔍 СКРИПТ ДИАГНОСТИКИ ПРОБЛЕМ С АВТОРИЗАЦИЕЙ И РЕГИСТРАЦИЕЙ
# Проверяет все возможные причины проблем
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

log_step "ДИАГНОСТИКА ПРОБЛЕМ С АВТОРИЗАЦИЕЙ И РЕГИСТРАЦИЕЙ"

# 1. Проверка .env файла
log_step "1. Проверка конфигурации (.env)"

if [ ! -f ".env" ]; then
    log_error "Файл .env не найден!"
    exit 1
fi

log_success "Файл .env найден"

# Проверка DATABASE_URL
if ! grep -q "^DATABASE_URL=" .env; then
    log_error "DATABASE_URL не найден в .env"
    exit 1
fi

DATABASE_URL=$(grep "^DATABASE_URL=" .env | cut -d'=' -f2- | tr -d '"')
if [ -z "$DATABASE_URL" ]; then
    log_error "DATABASE_URL пустой"
    exit 1
fi

log_success "DATABASE_URL установлен"

# Проверка JWT_SECRET
if ! grep -q "^JWT_SECRET=" .env; then
    log_error "JWT_SECRET не найден в .env"
    log_info "Генерируем новый JWT_SECRET..."
    JWT_SECRET=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-64)
    echo "JWT_SECRET=$JWT_SECRET" >> .env
    log_success "JWT_SECRET добавлен в .env"
else
    JWT_SECRET=$(grep "^JWT_SECRET=" .env | cut -d'=' -f2- | tr -d '"')
    if [ "$JWT_SECRET" = "your-secret-key" ] || [ -z "$JWT_SECRET" ]; then
        log_error "JWT_SECRET использует дефолтное значение или пустой!"
        log_info "Генерируем новый JWT_SECRET..."
        JWT_SECRET=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-64)
        sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|" .env
        log_success "JWT_SECRET обновлен"
    else
        log_success "JWT_SECRET установлен (длина: ${#JWT_SECRET} символов)"
    fi
fi

# 2. Проверка подключения к БД
log_step "2. Проверка подключения к базе данных"

log_info "Проверка подключения к PostgreSQL..."
export $(grep -v '^#' .env | xargs)

# Проверяем через Prisma
if npx prisma db pull > /dev/null 2>&1; then
    log_success "Подключение к БД работает"
else
    log_error "Не удалось подключиться к БД"
    log_info "Проверьте DATABASE_URL: $DATABASE_URL"
    exit 1
fi

# 3. Проверка таблицы User
log_step "3. Проверка таблицы User"

log_info "Проверка наличия таблицы User..."
TABLE_EXISTS=$(npx prisma db execute --stdin <<< 'SELECT 1 FROM "User" LIMIT 1;' 2>/dev/null | grep -c "1" || echo "0")

if [ "$TABLE_EXISTS" = "0" ]; then
    log_error "Таблица User не найдена!"
    log_info "Создаем таблицу User..."
    npx prisma db push --accept-data-loss --skip-generate || {
        log_error "Не удалось создать таблицу User"
        exit 1
    }
    npx prisma generate || {
        log_error "Не удалось сгенерировать Prisma клиент"
        exit 1
    }
    log_success "Таблица User создана"
else
    log_success "Таблица User существует"
fi

# 4. Проверка структуры таблицы User
log_step "4. Проверка структуры таблицы User"

REQUIRED_COLUMNS=("id" "email" "password" "role" "isActive")
MISSING_COLUMNS=()

for column in "${REQUIRED_COLUMNS[@]}"; do
    if npx prisma db execute --stdin <<< "SELECT \"$column\" FROM \"User\" LIMIT 1;" > /dev/null 2>&1; then
        log_success "Колонка $column существует"
    else
        MISSING_COLUMNS+=("$column")
        log_warning "Колонка $column отсутствует"
    fi
done

if [ ${#MISSING_COLUMNS[@]} -gt 0 ]; then
    log_error "Отсутствуют колонки: ${MISSING_COLUMNS[*]}"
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
fi

# 5. Проверка зависимостей
log_step "5. Проверка зависимостей"

REQUIRED_PACKAGES=("bcryptjs" "jsonwebtoken" "@prisma/client" "express")
for package in "${REQUIRED_PACKAGES[@]}"; do
    if npm list "$package" > /dev/null 2>&1; then
        log_success "Пакет $package установлен"
    else
        log_error "Пакет $package не найден"
        log_info "Устанавливаем $package..."
        npm install "$package" || {
            log_error "Не удалось установить $package"
            exit 1
        }
    fi
done

# 6. Проверка сборки
log_step "6. Проверка сборки проекта"

log_info "Компиляция TypeScript..."
if npm run build > /dev/null 2>&1; then
    log_success "Проект собран успешно"
else
    log_error "Не удалось собрать проект"
    npm run build
    exit 1
fi

# 7. Проверка тестового пользователя
log_step "7. Проверка тестового пользователя"

log_info "Проверка наличия пользователей в БД..."
USER_COUNT=$(npx prisma db execute --stdin <<< 'SELECT COUNT(*) FROM "User";' 2>/dev/null | grep -o '[0-9]*' | head -1 || echo "0")

if [ "$USER_COUNT" = "0" ]; then
    log_warning "В базе данных нет пользователей"
    log_info "Вы можете создать пользователя через регистрацию или через Prisma Studio: npx prisma studio"
else
    log_success "В базе данных найдено пользователей: $USER_COUNT"
fi

# 8. Финальная проверка
log_step "8. Финальная проверка"

log_info "Проверка всех необходимых файлов..."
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
log_info "  1. Убедитесь, что backend запущен: sudo systemctl restart arxant-crm-backend"
log_info "  2. Проверьте логи: journalctl -u arxant-crm-backend -f"
log_info "  3. Проверьте health endpoint: curl http://localhost:3001/health"
log_info "  4. Попробуйте авторизацию через API"
log_info ""
log_info "Если проблемы остались, проверьте:"
log_info "  - Логи backend: journalctl -u arxant-crm-backend -n 100"
log_info "  - Логи Nginx: sudo tail -f /var/log/nginx/error.log"
log_info "  - Подключение к БД: npx prisma studio"

