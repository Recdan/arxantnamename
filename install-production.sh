#!/bin/bash

###############################################################################
# Скрипт автоматической установки CRM Автосервис на VPS (Production)
# Версия: 2.1.0
# Дата: 2025-01-XX
# Поддерживает: Ubuntu 20.04, 22.04, 24.04
###############################################################################

set -e  # Остановка при ошибке

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Функции для вывода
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
    echo -e "\n${CYAN}=== $1 ===${NC}\n"
}

# Показ справки
show_help() {
    echo "Использование: $0 [OPTIONS]"
    echo ""
    echo "Опции:"
    echo "  -d, --domain DOMAIN       Доменное имя (обязательно)"
    echo "  -e, --email EMAIL         Email для Let's Encrypt SSL"
    echo "  -p, --path PATH           Путь установки (по умолчанию: /var/www/arxant-crm)"
    echo "  --db-name NAME            Имя базы данных (по умолчанию: arxant_crm)"
    echo "  --db-user USER            Пользователь БД (по умолчанию: arxant_user)"
    echo "  --db-password PASSWORD    Пароль БД (по умолчанию: генерируется автоматически)"
    echo "  --no-ssl                  Не устанавливать SSL сертификат"
    echo "  -h, --help                Показать эту справку"
    echo ""
    echo "Примеры:"
    echo "  $0 -d arxant-servis.ru -e admin@example.com"
    echo "  $0 --domain arxant-servis.ru --email admin@example.com --path /opt/arxant-crm"
    echo ""
    echo "Или через переменные окружения:"
    echo "  DOMAIN_NAME=arxant-servis.ru EMAIL=admin@example.com $0"
}

# Парсинг аргументов командной строки
INSTALL_SSL=true
while [[ $# -gt 0 ]]; do
    case $1 in
        -d|--domain)
            DOMAIN_NAME="$2"
            shift 2
            ;;
        -e|--email)
            EMAIL="$2"
            shift 2
            ;;
        -p|--path)
            PROJECT_PATH="$2"
            shift 2
            ;;
        --db-name)
            DB_NAME="$2"
            shift 2
            ;;
        --db-user)
            DB_USER="$2"
            shift 2
            ;;
        --db-password)
            DB_PASSWORD="$2"
            shift 2
            ;;
        --no-ssl)
            INSTALL_SSL=false
            shift
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        *)
            log_error "Неизвестный параметр: $1"
            show_help
            exit 1
            ;;
    esac
done

# Проверка обязательных параметров
if [ -z "$DOMAIN_NAME" ]; then
    log_error "Доменное имя обязательно!"
    echo ""
    show_help
    exit 1
fi

# Установка значений по умолчанию
PROJECT_PATH=${PROJECT_PATH:-/var/www/arxant-crm}
PROD_MODE=y
INSTALL_DB=y
DB_NAME=${DB_NAME:-arxant_crm}
DB_USER=${DB_USER:-arxant_user}
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}

# Генерация пароля БД если не задан
if [ -z "$DB_PASSWORD" ]; then
    DB_PASSWORD=$(openssl rand -base64 24 | tr -d "=+/" | cut -c1-20)
    AUTO_GENERATED_PASSWORD=true
else
    AUTO_GENERATED_PASSWORD=false
fi

log_step "Параметры установки (Production)"
log_info "Доменное имя: $DOMAIN_NAME"
log_info "Путь проекта: $PROJECT_PATH"
log_info "Email для SSL: ${EMAIL:-не указан}"
log_info "База данных: $DB_NAME"
log_info "Пользователь БД: $DB_USER"
if [ "$AUTO_GENERATED_PASSWORD" = "true" ]; then
    log_info "Пароль БД: $DB_PASSWORD (сгенерирован автоматически)"
else
    log_info "Пароль БД: ******** (задан вручную)"
fi
log_info "Установка SSL: $INSTALL_SSL"

echo ""
read -p "Продолжить установку? (y/n): " CONFIRM
if [ "$CONFIRM" != "y" ]; then
    log_info "Установка отменена"
    exit 0
fi

# Экспорт переменных для основного скрипта
export DOMAIN_NAME
export PROJECT_PATH
export EMAIL
export PROD_MODE
export INSTALL_DB
export DB_NAME
export DB_USER
export DB_PASSWORD
export DB_HOST
export DB_PORT

# Запуск основного скрипта установки
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
"$SCRIPT_DIR/install.sh"

# Дополнительная информация после установки
if [ "$INSTALL_SSL" = "false" ]; then
    echo ""
    log_warning "SSL сертификат не был установлен"
    log_info "Установите его позже: certbot --nginx -d $DOMAIN_NAME"
fi

echo ""
log_success "Установка завершена!"
log_info "Сайт доступен: http://$DOMAIN_NAME"
if [ "$INSTALL_SSL" = "true" ] && [ -n "$EMAIL" ]; then
    log_info "HTTPS доступен: https://$DOMAIN_NAME"
fi

