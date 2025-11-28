#!/bin/bash

###############################################################################
# Скрипт диагностики проблем с сайтом
###############################################################################

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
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
    echo -e "\n${CYAN}=== $1 ===${NC}\n"
}

echo -e "${CYAN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║     Диагностика сайта arxant-servis.ru                   ║${NC}"
echo -e "${CYAN}╚════════════════════════════════════════════════════════════╝${NC}\n"

# 1. Проверка Nginx
log_step "1. Проверка статуса Nginx"
if systemctl is-active --quiet nginx; then
    log_success "Nginx запущен"
    systemctl status nginx --no-pager -l | head -10
else
    log_error "Nginx не запущен!"
    echo "Попробуйте запустить: sudo systemctl start nginx"
fi

# 2. Проверка конфигурации Nginx
log_step "2. Проверка конфигурации Nginx"
if nginx -t 2>&1; then
    log_success "Конфигурация Nginx корректна"
else
    log_error "Ошибки в конфигурации Nginx!"
fi

# 3. Проверка конфигурационного файла
log_step "3. Проверка конфигурационного файла"
NGINX_CONFIG="/etc/nginx/sites-available/arxant-crm"
if [ -f "$NGINX_CONFIG" ]; then
    log_success "Конфигурационный файл найден: $NGINX_CONFIG"
    echo ""
    echo "Содержимое конфигурации:"
    cat "$NGINX_CONFIG"
else
    log_error "Конфигурационный файл не найден: $NGINX_CONFIG"
fi

# 4. Проверка символической ссылки
log_step "4. Проверка активации конфигурации"
if [ -L "/etc/nginx/sites-enabled/arxant-crm" ]; then
    log_success "Конфигурация активирована"
else
    log_warning "Конфигурация не активирована"
    echo "Выполните: sudo ln -sf $NGINX_CONFIG /etc/nginx/sites-enabled/"
fi

# 5. Проверка директории проекта
log_step "5. Проверка директории проекта"
PROJECT_PATH="/var/www/arxant-crm"
if [ -d "$PROJECT_PATH" ]; then
    log_success "Директория проекта существует: $PROJECT_PATH"
    
    # Проверка dist
    if [ -d "$PROJECT_PATH/dist" ]; then
        log_success "Директория dist существует"
        DIST_SIZE=$(du -sh "$PROJECT_PATH/dist" | cut -f1)
        echo "Размер dist: $DIST_SIZE"
        
        # Проверка index.html
        if [ -f "$PROJECT_PATH/dist/index.html" ]; then
            log_success "index.html найден"
        else
            log_error "index.html не найден в dist!"
        fi
    else
        log_error "Директория dist не существует!"
        echo "Выполните сборку: cd $PROJECT_PATH && npm run build"
    fi
else
    log_error "Директория проекта не существует: $PROJECT_PATH"
fi

# 6. Проверка прав доступа
log_step "6. Проверка прав доступа"
if [ -d "$PROJECT_PATH" ]; then
    OWNER=$(stat -c '%U:%G' "$PROJECT_PATH" 2>/dev/null || stat -f '%Su:%Sg' "$PROJECT_PATH" 2>/dev/null)
    PERMS=$(stat -c '%a' "$PROJECT_PATH" 2>/dev/null || stat -f '%A' "$PROJECT_PATH" 2>/dev/null)
    echo "Владелец: $OWNER"
    echo "Права: $PERMS"
    
    if [ "$OWNER" = "www-data:www-data" ] || [ "$OWNER" = "nginx:nginx" ]; then
        log_success "Права доступа корректны"
    else
        log_warning "Права доступа могут быть некорректны"
        echo "Выполните: sudo chown -R www-data:www-data $PROJECT_PATH"
    fi
fi

# 7. Проверка портов
log_step "7. Проверка портов"
if netstat -tuln 2>/dev/null | grep -q ":80 "; then
    log_success "Порт 80 открыт"
    netstat -tuln | grep ":80 "
else
    log_warning "Порт 80 может быть не открыт"
fi

if netstat -tuln 2>/dev/null | grep -q ":443 "; then
    log_success "Порт 443 открыт"
    netstat -tuln | grep ":443 "
else
    log_info "Порт 443 не открыт (SSL может быть не настроен)"
fi

# 8. Проверка Firewall
log_step "8. Проверка Firewall"
if command -v ufw &> /dev/null; then
    UFW_STATUS=$(ufw status | head -1)
    echo "Статус UFW: $UFW_STATUS"
    if ufw status | grep -q "Status: active"; then
        if ufw status | grep -q "80/tcp"; then
            log_success "Порт 80 разрешен в firewall"
        else
            log_warning "Порт 80 может быть заблокирован в firewall"
            echo "Выполните: sudo ufw allow 80/tcp"
        fi
    fi
fi

# 9. Проверка DNS
log_step "9. Проверка DNS"
DOMAIN="arxant-servis.ru"
if command -v dig &> /dev/null; then
    DNS_IP=$(dig +short $DOMAIN | head -1)
    if [ ! -z "$DNS_IP" ]; then
        log_success "DNS резолвится: $DOMAIN -> $DNS_IP"
        SERVER_IP=$(curl -s ifconfig.me || curl -s ipinfo.io/ip)
        echo "IP сервера: $SERVER_IP"
        if [ "$DNS_IP" = "$SERVER_IP" ]; then
            log_success "DNS указывает на этот сервер"
        else
            log_warning "DNS может указывать на другой IP"
            echo "Ожидается: $SERVER_IP"
            echo "Получено: $DNS_IP"
        fi
    else
        log_error "DNS не резолвится для $DOMAIN"
    fi
else
    log_warning "dig не установлен, пропускаем проверку DNS"
fi

# 10. Проверка локальной доступности
log_step "10. Проверка локальной доступности"
if curl -s -o /dev/null -w "%{http_code}" http://localhost | grep -q "200\|301\|302"; then
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost)
    log_success "Сайт доступен локально (HTTP $HTTP_CODE)"
else
    log_error "Сайт недоступен локально"
    echo "Ответ сервера:"
    curl -I http://localhost 2>&1 | head -5
fi

# 11. Проверка логов
log_step "11. Последние ошибки в логах Nginx"
if [ -f "/var/log/nginx/arxant-crm-error.log" ]; then
    echo "Последние 10 строк из error.log:"
    tail -10 /var/log/nginx/arxant-crm-error.log
else
    log_warning "Файл логов не найден"
fi

# 12. Проверка процессов
log_step "12. Проверка процессов"
if pgrep -x nginx > /dev/null; then
    log_success "Процессы Nginx запущены:"
    ps aux | grep nginx | grep -v grep
else
    log_error "Процессы Nginx не найдены"
fi

# Итоговые рекомендации
echo -e "\n${CYAN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║     Рекомендации                                              ║${NC}"
echo -e "${CYAN}╚════════════════════════════════════════════════════════════╝${NC}\n"

echo "Если сайт не загружается, проверьте:"
echo "1. Nginx запущен: sudo systemctl status nginx"
echo "2. Конфигурация корректна: sudo nginx -t"
echo "3. Файлы собраны: ls -la /var/www/arxant-crm/dist"
echo "4. DNS настроен: dig arxant-servis.ru"
echo "5. Firewall разрешает порт 80: sudo ufw status"
echo "6. Логи ошибок: sudo tail -f /var/log/nginx/arxant-crm-error.log"
echo ""
echo "Полезные команды:"
echo "  - Перезапуск Nginx: sudo systemctl restart nginx"
echo "  - Перезагрузка конфигурации: sudo systemctl reload nginx"
echo "  - Проверка конфигурации: sudo nginx -t"
echo "  - Просмотр логов: sudo tail -f /var/log/nginx/arxant-crm-error.log"

