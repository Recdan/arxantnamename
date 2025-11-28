#!/bin/bash

# Скрипт для исправления проблем с деплоем
# Использование: ./fix-deployment.sh

set -e

echo "=== Исправление деплоя CRM Автосервис ==="
echo ""

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Функции для вывода
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Проверка, что скрипт запущен от root или с sudo
if [ "$EUID" -ne 0 ]; then 
    log_error "Скрипт должен быть запущен от root или с sudo"
    exit 1
fi

PROJECT_DIR="/var/www/arxant-crm"
DIST_DIR="$PROJECT_DIR/dist"

log_info "Директория проекта: $PROJECT_DIR"

# 1. Проверка существования директории проекта
if [ ! -d "$PROJECT_DIR" ]; then
    log_error "Директория проекта не найдена: $PROJECT_DIR"
    exit 1
fi

cd "$PROJECT_DIR"

# 2. Проверка наличия package.json
if [ ! -f "package.json" ]; then
    log_error "package.json не найден в $PROJECT_DIR"
    exit 1
fi

# 3. Проверка Node.js
if ! command -v node &> /dev/null; then
    log_error "Node.js не установлен"
    exit 1
fi

NODE_VERSION=$(node -v)
log_info "Версия Node.js: $NODE_VERSION"

# 4. Очистка старых файлов сборки
log_info "Очистка старых файлов сборки..."
if [ -d "$DIST_DIR" ]; then
    rm -rf "$DIST_DIR"
    log_info "Старая директория dist удалена"
fi

# 5. Установка зависимостей (если нужно)
if [ ! -d "node_modules" ]; then
    log_info "Установка зависимостей..."
    npm install
else
    log_info "Зависимости уже установлены"
fi

# 6. Сборка проекта
log_info "Сборка проекта..."
npm run build

# 7. Проверка результата сборки
if [ ! -d "$DIST_DIR" ]; then
    log_error "Директория dist не была создана после сборки"
    exit 1
fi

log_info "Проверка файлов в dist..."
if [ ! -f "$DIST_DIR/index.html" ]; then
    log_error "index.html не найден в dist"
    exit 1
fi

# Проверка наличия основных файлов
ASSETS_DIR="$DIST_DIR/assets"
if [ -d "$ASSETS_DIR" ]; then
    ASSET_COUNT=$(find "$ASSETS_DIR" -type f | wc -l)
    log_info "Найдено файлов в assets: $ASSET_COUNT"
    
    # Проверка наличия CSS и JS файлов
    CSS_FILES=$(find "$ASSETS_DIR" -name "*.css" | wc -l)
    JS_FILES=$(find "$ASSETS_DIR" -name "*.js" | wc -l)
    
    log_info "CSS файлов: $CSS_FILES"
    log_info "JS файлов: $JS_FILES"
    
    if [ "$CSS_FILES" -eq 0 ] && [ "$JS_FILES" -eq 0 ]; then
        log_warning "Не найдено CSS или JS файлов в assets. Возможно, сборка прошла некорректно."
    fi
else
    log_warning "Директория assets не найдена"
fi

# 8. Установка правильных прав доступа
log_info "Установка прав доступа..."
chown -R www-data:www-data "$DIST_DIR"
chmod -R 755 "$DIST_DIR"

# 9. Проверка содержимого index.html
log_info "Проверка index.html..."
if grep -q 'href="/index.css"' "$DIST_DIR/index.html"; then
    log_warning "В собранном index.html найдена ссылка на /index.css"
    log_info "Исправляю index.html..."
    # Удаляем ссылку на несуществующий index.css
    sed -i 's|<link rel="stylesheet" href="/index.css">||g' "$DIST_DIR/index.html"
    log_info "index.html исправлен"
fi

# Проверка, что index.html содержит правильные ссылки на assets
if ! grep -q 'assets/' "$DIST_DIR/index.html" && ! grep -q 'type="module"' "$DIST_DIR/index.html"; then
    log_warning "index.html может содержать неправильные ссылки"
fi

# 10. Создание favicon.ico (если отсутствует)
if [ ! -f "$DIST_DIR/favicon.ico" ]; then
    log_warning "favicon.ico не найден. Создаю пустой файл для избежания ошибок..."
    touch "$DIST_DIR/favicon.ico"
    chown www-data:www-data "$DIST_DIR/favicon.ico"
    chmod 644 "$DIST_DIR/favicon.ico"
fi

# 11. Проверка конфигурации Nginx
log_info "Проверка конфигурации Nginx..."
if nginx -t 2>&1 | grep -q "successful"; then
    log_info "Конфигурация Nginx корректна"
    log_info "Перезагрузка Nginx..."
    systemctl reload nginx
else
    log_error "Ошибка в конфигурации Nginx:"
    nginx -t
    exit 1
fi

# 12. Финальная проверка
log_info "Финальная проверка..."
if [ -f "$DIST_DIR/index.html" ]; then
    HTML_SIZE=$(du -h "$DIST_DIR/index.html" | cut -f1)
    log_info "index.html найден (размер: $HTML_SIZE)"
    
    # Проверка структуры dist
    DIST_SIZE=$(du -sh "$DIST_DIR" | cut -f1)
    log_info "Размер dist: $DIST_SIZE"
    
    echo ""
    log_info "=== Деплой успешно исправлен! ==="
    echo ""
    log_info "Проверьте сайт: http://arxant-servis.ru"
    echo ""
    log_info "Для просмотра логов используйте:"
    echo "  tail -f /var/log/nginx/arxant-crm-error.log"
    echo "  tail -f /var/log/nginx/arxant-crm-access.log"
else
    log_error "index.html не найден после всех операций"
    exit 1
fi

