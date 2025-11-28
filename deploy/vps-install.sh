#!/bin/bash

###############################################################################
# Скрипт автоматической установки CRM Автосервис на VPS
# Версия: 1.0.0
# Дата: 2025-01-XX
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

# Проверка прав root
check_root() {
    if [ "$EUID" -ne 0 ]; then 
        log_error "Пожалуйста, запустите скрипт с правами root (sudo)"
        exit 1
    fi
}

# Определение ОС
detect_os() {
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        OS=$ID
        OS_VERSION=$VERSION_ID
        log_info "Обнаружена ОС: $OS $OS_VERSION"
    else
        log_error "Не удалось определить ОС"
        exit 1
    fi
}

# Обновление системы
update_system() {
    log_step "Обновление системы"
    
    if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
        apt-get update
        apt-get upgrade -y
        apt-get install -y curl wget git build-essential
    elif [ "$OS" = "centos" ] || [ "$OS" = "rhel" ]; then
        yum update -y
        yum install -y curl wget git gcc gcc-c++ make
    else
        log_error "Неподдерживаемая ОС: $OS"
        exit 1
    fi
    
    log_success "Система обновлена"
}

# Установка Node.js
install_nodejs() {
    log_step "Установка Node.js"
    
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node -v)
        log_info "Node.js уже установлен: $NODE_VERSION"
        
        # Проверка версии (нужна >= 18)
        NODE_MAJOR=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
        if [ "$NODE_MAJOR" -lt 18 ]; then
            log_warning "Требуется Node.js >= 18, текущая версия: $NODE_VERSION"
            log_info "Установка новой версии Node.js..."
        else
            log_success "Версия Node.js подходит: $NODE_VERSION"
            return
        fi
    fi
    
    # Установка Node.js через nvm или напрямую
    if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
        curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
        apt-get install -y nodejs
    elif [ "$OS" = "centos" ] || [ "$OS" = "rhel" ]; then
        curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
        yum install -y nodejs
    fi
    
    log_success "Node.js установлен: $(node -v)"
    log_success "npm установлен: $(npm -v)"
}

# Установка Nginx
install_nginx() {
    log_step "Установка Nginx"
    
    if command -v nginx &> /dev/null; then
        log_info "Nginx уже установлен: $(nginx -v 2>&1)"
    else
        if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
            apt-get install -y nginx
        elif [ "$OS" = "centos" ] || [ "$OS" = "rhel" ]; then
            yum install -y nginx
        fi
        
        systemctl enable nginx
        systemctl start nginx
        log_success "Nginx установлен и запущен"
    fi
}

# Установка PM2
install_pm2() {
    log_step "Установка PM2"
    
    if command -v pm2 &> /dev/null; then
        log_info "PM2 уже установлен: $(pm2 -v)"
    else
        npm install -g pm2
        pm2 startup systemd -u $SUDO_USER --hp /home/$SUDO_USER
        log_success "PM2 установлен"
    fi
}

# Создание пользователя для приложения
create_app_user() {
    log_step "Создание пользователя приложения"
    
    APP_USER="crm-app"
    if id "$APP_USER" &>/dev/null; then
        log_info "Пользователь $APP_USER уже существует"
    else
        useradd -m -s /bin/bash $APP_USER
        log_success "Пользователь $APP_USER создан"
    fi
}

# Клонирование/копирование проекта
setup_project() {
    log_step "Настройка проекта"
    
    APP_DIR="/opt/crm-autoservice"
    APP_USER="crm-app"
    
    # Создание директории
    mkdir -p $APP_DIR
    
    log_info "Директория проекта: $APP_DIR"
    
    # Проверка наличия файлов проекта
    if [ ! -f "$APP_DIR/package.json" ]; then
        log_warning "Файлы проекта не найдены в $APP_DIR"
        log_warning "Пожалуйста, скопируйте файлы проекта в $APP_DIR"
        log_warning "Или используйте git clone для клонирования репозитория"
        log_warning ""
        log_warning "Пример команды для копирования:"
        log_warning "  scp -r /path/to/project/* root@server:/opt/crm-autoservice/"
        return 1
    fi
    
    log_info "Файлы проекта найдены, устанавливаю права доступа..."
    
    # Установка прав на всю директорию проекта
    chown -R $APP_USER:$APP_USER $APP_DIR
    
    # Убедимся, что директория доступна для записи
    chmod -R 755 $APP_DIR
    
    # Если есть node_modules, установим права и на них
    if [ -d "$APP_DIR/node_modules" ]; then
        chown -R $APP_USER:$APP_USER $APP_DIR/node_modules
        log_info "Права на node_modules установлены"
    fi
    
    log_success "Права доступа установлены"
}

# Настройка переменных окружения
setup_env() {
    log_step "Настройка переменных окружения"
    
    APP_DIR="/opt/crm-autoservice"
    ENV_FILE="$APP_DIR/.env.production"
    
    if [ ! -f "$ENV_FILE" ]; then
        cat > $ENV_FILE << EOF
# Production Environment Variables
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# API Keys
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# Database (если используется)
# DATABASE_URL=postgresql://user:password@localhost:5432/crm_db

# Security
SESSION_SECRET=$(openssl rand -hex 32)
EOF
        chown $APP_USER:$APP_USER $ENV_FILE
        chmod 600 $ENV_FILE
        log_success "Файл .env.production создан"
        log_warning "Не забудьте заполнить VITE_GEMINI_API_KEY в $ENV_FILE"
    else
        log_info "Файл .env.production уже существует"
    fi
}

# Сборка проекта
build_project() {
    log_step "Сборка проекта"
    
    APP_DIR="/opt/crm-autoservice"
    APP_USER="crm-app"
    
    if [ ! -f "$APP_DIR/package.json" ]; then
        log_error "package.json не найден. Убедитесь, что проект скопирован в $APP_DIR"
        return 1
    fi
    
    cd $APP_DIR
    
    # Убедимся, что права установлены правильно перед установкой
    log_info "Проверка прав доступа..."
    chown -R $APP_USER:$APP_USER $APP_DIR
    
    # Удаление старого node_modules если есть проблемы с правами
    if [ -d "$APP_DIR/node_modules" ]; then
        log_info "Удаление старого node_modules для чистой установки..."
        rm -rf $APP_DIR/node_modules
        chown -R $APP_USER:$APP_USER $APP_DIR
    fi
    
    # Установка зависимостей
    log_info "Установка зависимостей..."
    sudo -u $APP_USER npm install --unsafe-perm=true
    
    # Установка прав на node_modules после установки
    if [ -d "$APP_DIR/node_modules" ]; then
        chown -R $APP_USER:$APP_USER $APP_DIR/node_modules
    fi
    
    # Сборка проекта
    log_info "Сборка проекта..."
    sudo -u $APP_USER npm run build
    
    # Установка прав на dist после сборки
    if [ -d "$APP_DIR/dist" ]; then
        chown -R $APP_USER:$APP_USER $APP_DIR/dist
    fi
    
    log_success "Проект собран"
}

# Настройка PM2
setup_pm2() {
    log_step "Настройка PM2"
    
    APP_DIR="/opt/crm-autoservice"
    APP_USER="crm-app"
    
    # Создание конфигурации PM2
    # Используем .cjs расширение, т.к. package.json содержит "type": "module"
    cat > $APP_DIR/ecosystem.config.cjs << EOF
module.exports = {
  apps: [{
    name: 'crm-autoservice',
    script: 'node_modules/vite/bin/vite.js',
    args: 'preview --host 0.0.0.0 --port 3000',
    cwd: '$APP_DIR',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/var/log/crm-autoservice/error.log',
    out_file: '/var/log/crm-autoservice/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
};
EOF
    
    # Удаляем старый .js файл, если существует
    if [ -f "$APP_DIR/ecosystem.config.js" ]; then
        rm -f $APP_DIR/ecosystem.config.js
        log_info "Удален старый ecosystem.config.js"
    fi
    
    chown $APP_USER:$APP_USER $APP_DIR/ecosystem.config.cjs
    
    # Создание директории для логов
    mkdir -p /var/log/crm-autoservice
    chown $APP_USER:$APP_USER /var/log/crm-autoservice
    
    log_success "Конфигурация PM2 создана"
}

# Настройка Nginx
setup_nginx() {
    log_step "Настройка Nginx"
    
    NGINX_CONFIG="/etc/nginx/sites-available/crm-autoservice"
    NGINX_ENABLED="/etc/nginx/sites-enabled/crm-autoservice"
    
    # Запрос домена
    read -p "Введите доменное имя (или нажмите Enter для использования IP): " DOMAIN
    
    if [ -z "$DOMAIN" ]; then
        DOMAIN="_"
        SERVER_NAME=""
    else
        SERVER_NAME="server_name $DOMAIN www.$DOMAIN;"
    fi
    
    cat > $NGINX_CONFIG << EOF
server {
    listen 80;
    $SERVER_NAME
    
    # Логи
    access_log /var/log/nginx/crm-autoservice-access.log;
    error_log /var/log/nginx/crm-autoservice-error.log;
    
    # Максимальный размер загружаемых файлов
    client_max_body_size 50M;
    
    # Проксирование на приложение
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        # Таймауты
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Статические файлы (если нужно)
    location /static {
        alias /opt/crm-autoservice/dist;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
EOF
    
    # Создание символической ссылки
    if [ -f "$NGINX_ENABLED" ]; then
        rm $NGINX_ENABLED
    fi
    ln -s $NGINX_CONFIG $NGINX_ENABLED
    
    # Удаление дефолтной конфигурации
    if [ -f "/etc/nginx/sites-enabled/default" ]; then
        rm /etc/nginx/sites-enabled/default
    fi
    
    # Проверка конфигурации
    nginx -t
    
    if [ $? -eq 0 ]; then
        systemctl reload nginx
        log_success "Nginx настроен"
    else
        log_error "Ошибка в конфигурации Nginx"
        exit 1
    fi
}

# Настройка firewall
setup_firewall() {
    log_step "Настройка Firewall"
    
    if command -v ufw &> /dev/null; then
        ufw allow 22/tcp
        ufw allow 80/tcp
        ufw allow 443/tcp
        ufw --force enable
        log_success "UFW настроен"
    elif command -v firewall-cmd &> /dev/null; then
        firewall-cmd --permanent --add-service=ssh
        firewall-cmd --permanent --add-service=http
        firewall-cmd --permanent --add-service=https
        firewall-cmd --reload
        log_success "Firewalld настроен"
    else
        log_warning "Firewall не обнаружен, настройте вручную"
    fi
}

# Запуск приложения
start_application() {
    log_step "Запуск приложения"
    
    APP_DIR="/opt/crm-autoservice"
    APP_USER="crm-app"
    
    cd $APP_DIR
    
    # Остановка предыдущего процесса (если есть)
    sudo -u $APP_USER pm2 delete crm-autoservice 2>/dev/null || true
    
    # Запуск через PM2
    sudo -u $APP_USER pm2 start ecosystem.config.cjs
    sudo -u $APP_USER pm2 save
    
    log_success "Приложение запущено"
    log_info "Проверка статуса: sudo -u $APP_USER pm2 status"
    log_info "Просмотр логов: sudo -u $APP_USER pm2 logs crm-autoservice"
}

# Установка SSL сертификата (Let's Encrypt)
setup_ssl() {
    log_step "Настройка SSL (Let's Encrypt)"
    
    read -p "Установить SSL сертификат? (y/n): " INSTALL_SSL
    
    if [ "$INSTALL_SSL" != "y" ]; then
        log_info "Пропуск установки SSL"
        return
    fi
    
    read -p "Введите доменное имя: " DOMAIN
    
    if [ -z "$DOMAIN" ]; then
        log_warning "Домен не указан, пропуск установки SSL"
        return
    fi
    
    # Установка certbot
    if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
        apt-get install -y certbot python3-certbot-nginx
    elif [ "$OS" = "centos" ] || [ "$OS" = "rhel" ]; then
        yum install -y certbot python3-certbot-nginx
    fi
    
    # Получение сертификата
    certbot --nginx -d $DOMAIN -d www.$DOMAIN --non-interactive --agree-tos --email admin@$DOMAIN
    
    # Автоматическое обновление
    systemctl enable certbot.timer
    
    log_success "SSL сертификат установлен"
}

# Главная функция
main() {
    log_info "=========================================="
    log_info "  Установка CRM Автосервис на VPS"
    log_info "=========================================="
    log_info ""
    
    check_root
    detect_os
    
    update_system
    install_nodejs
    install_nginx
    install_pm2
    create_app_user
    setup_project
    setup_env
    build_project
    setup_pm2
    setup_nginx
    setup_firewall
    start_application
    
    read -p "Установить SSL сертификат? (y/n): " INSTALL_SSL
    if [ "$INSTALL_SSL" = "y" ]; then
        setup_ssl
    fi
    
    log_step "Установка завершена!"
    log_info ""
    log_success "Приложение доступно по адресу:"
    log_info "  - HTTP: http://$(hostname -I | awk '{print $1}')"
    if [ ! -z "$DOMAIN" ] && [ "$DOMAIN" != "_" ]; then
        log_info "  - HTTP: http://$DOMAIN"
    fi
    log_info ""
    log_info "Полезные команды:"
    log_info "  - Статус приложения: sudo -u crm-app pm2 status"
    log_info "  - Логи приложения: sudo -u crm-app pm2 logs crm-autoservice"
    log_info "  - Перезапуск: sudo -u crm-app pm2 restart crm-autoservice"
    log_info "  - Остановка: sudo -u crm-app pm2 stop crm-autoservice"
    log_info ""
}

# Запуск
main

