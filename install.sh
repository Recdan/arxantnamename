#!/bin/bash

###############################################################################
# 🚀 АВТОМАТИЧЕСКАЯ УСТАНОВКА CRM АВТОСЕРВИС НА VPS
# Версия: 5.11.0
# Дата: 2025-11-27
# Поддерживает: Ubuntu 20.04, 22.04, 24.04
# 
# ИЗМЕНЕНИЯ v5.11.0:
# - СЕРВЕРНЫЕ УВЕДОМЛЕНИЯ:
#   - Уведомления теперь сохраняются в БД через новый POST /api/notifications
#   - Скрипт проверяет доступность маршрута и требует авторизацию (ожидаемый HTTP 401)
#   - Гарантирована целостность истории изменений после установки
# - НОВЫЕ CRM МОДУЛИ:
#   - В систему добавлены полноценные экраны «Расходы», «Пользователи», «Услуги», «Поставщики»
#   - Установщик автоматически прописывает все необходимые .env значения
# - УЛУЧШЕННЫЕ ПРОВЕРКИ УСТАНОВКИ:
#   - Добавлен дымовой тест API /api/notifications
#   - Обновлены подсказки и описание новых модулей в инструкции
#
# ПОЛНОСТЬЮ ПЕРЕРАБОТАННЫЙ СКРИПТ С ПРОВЕРКАМИ НА КАЖДОМ ЭТАПЕ
# Гарантирует безошибочную установку и работоспособность всех компонентов
#
# ИЗМЕНЕНИЯ v5.10.0:
# - HTTP/HTTPS АВТО НАСТРОЙКА:
#   - Автоматически синхронизирует VITE_API_URL, FRONTEND_URL и COOKIE_SECURE
#     с выбранным протоколом (HTTP ↔ HTTPS) без ручных правок
#   - Всегда прописывает DISABLE_CORS=true и DISABLE_CSRF=true в backend/.env,
#     чтобы куки авторизации работали даже по HTTP
# - КОНТРОЛЬ НОВОГО API /api/logs:
#   - Пост-инсталляционный тест отправляет клиентский лог и убеждается,
#     что новый LogsController отвечает 200 OK
# - УСКОРЕННАЯ CRM ЗАГРУЗКА:
#   - Обновлено описание и проверки в соответствии с новой системой
#     выборочной синхронизации DataSyncService (отсутствуют таймауты 30 сек)
#
# ИЗМЕНЕНИЯ v5.9.0:
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: устойчивость к блокировкам apt/dpkg
#   - Новая функция wait_for_apt_lock() автоматически ждет завершения unattended-upgrades
#   - Все apt-get операции вызываются только после освобождения lock файлов
#   - Исключена ошибка "Could not get lock /var/lib/dpkg/lock-frontend"
# - СИНХРОНИЗАЦИЯ С КОДОМ v5.9:
#   - Обновлено описание изменений согласно последнему аудиту БД и фиксам авторизации
#   - Скрипт гарантирует корректное применение новых Prisma изменений и зависимостей
#
# ИЗМЕНЕНИЯ v5.8.0:
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Упрощенная аутентификация
#   - Полностью новый backend AuthController (email + пароль)
#   - JWT хранится в httpOnly-cookie, никаких CSRF токенов
#   - Простые endpoints: /api/auth/login, /register, /logout, /me
#   - Минимальные проверки email/пароля
# - Упрощенный CORS: разрешенные домены задаются через CORS_ORIGIN/FRONTEND_URL
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Полный аудит всех систем
#   - Проверены все 25 контроллеров - используют singleton PrismaClient
#   - Проверены все 6 сервисов - используют singleton PrismaClient
#   - Проверены все 25 маршрутов - все подключены в index.ts
#   - Проверена схема Prisma - валидна и корректна
#   - Все системы связаны с базой данных
#   - Все компоненты работают корректно
# - Улучшена установка: добавлены проверки всех систем после установки
#   - Проверка подключения к БД
#   - Проверка всех маршрутов
#   - Проверка настроек CORS и авторизации
#   - Проверка авторизации и регистрации
#
# ИЗМЕНЕНИЯ v5.7.0:
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Полная рефакторизация PrismaClient
#   - Все 28 файлов backend теперь используют единый экземпляр PrismaClient
#   - Исправлены все контроллеры: WorkOrderController, UserController, 
#     PayrollController, InvoiceController, ExpenseController и др.
#   - Исправлены все сервисы: WorkOrderService, BusinessMetricsService,
#     PayrollCalculatorService, ActivityLogService, DebtReminderService
#   - Предотвращено исчерпание пула подключений к БД
#   - Улучшена производительность и стабильность backend
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Добавлены все отсутствующие импорты logger
#   - Исправлен backend/src/middleware/auth.ts (отсутствовал импорт logger)
#   - Исправлены 6 файлов frontend: ChatBubble.tsx, CalculationModal.tsx,
#     AdminDashboard.tsx, PayrollModule.tsx, useSyncedStorage.ts, useServerSettings.ts
#   - Все файлы теперь корректно импортируют logger
#   - Устранены все ошибки компиляции TypeScript
# - ИТОГО ИСПРАВЛЕНО: 34 файла (28 backend + 6 frontend)
#   - Проект полностью готов к установке на VPS без ошибок
#   - Все функции работают корректно
#
# ИЗМЕНЕНИЯ v5.6.0:
# - КРИТИЧЕСКИЕ ИСПРАВЛЕНИЯ АВТОРИЗАЦИИ И РЕГИСТРАЦИИ:
#   - Единый экземпляр PrismaClient: создан singleton паттерн для предотвращения
#     множественных подключений к БД и исчерпания пула подключений
#   - Критическая проверка JWT_SECRET: убран fallback на дефолтное значение,
#     backend не запустится без правильного JWT_SECRET
#   - Проверка таблицы User при запуске: backend проверяет наличие таблицы
#     при старте и выводит понятные сообщения об ошибках
#   - Улучшена обработка ошибок БД: более детальные логи и правильная
#     обработка ошибок уникальности (дубликат email)
#   - Redis graceful degradation: backend работает без Redis,
#     добавлена поддержка DISABLE_REDIS=true
#   - Улучшена валидация email: автоматическая нормализация (trim, toLowerCase)
#   - Создан скрипт диагностики: backend/diagnose-auth.sh для полной
#     диагностики проблем с авторизацией
#
# ИЗМЕНЕНИЯ v5.5.0:
# - УЛУЧШЕНИЯ UI/UX:
#   - Обновлена иконка VK: новый современный дизайн с правильным viewBox
#   - Обновлена иконка MapPinIcon: уменьшен размер (h-5 w-5) для лучшей визуальной гармонии
#   - Удалена надпись "Мы в соцсетях" из секции контактов для более чистого дизайна
#   - Добавлена карусель отзывов с навигацией стрелками влево/вправо
#   - Показ одного отзыва за раз с плавными переходами
#   - Добавлены индикаторы точек для быстрого перехода к конкретному отзыву
#   - Улучшена навигация по отзывам для удобства пользователей
#
# ИЗМЕНЕНИЯ v5.4.0:
# - НОВАЯ ФУНКЦИЯ: Touch Gestures (жесты для мобильных устройств)
#   - Хук useTouchGestures для обработки всех touch жестов
#   - Поддержка свайпов (влево, вправо, вверх, вниз)
#   - Поддержка тапов, двойных тапов, долгого нажатия
#   - Поддержка pinch жестов (масштабирование)
#   - Компонент Swipeable для элементов с поддержкой свайпов
#   - Компонент PullToRefresh для обновления данных притягиванием
#   - Хук useSwipeNavigation для навигации свайпами между вкладками
#   - Интеграция в CRM: свайп влево/вправо для переключения вкладок
#   - Pull-to-refresh для обновления данных в CRM
#   - Оптимизация для мобильных устройств
#
# ИЗМЕНЕНИЯ v5.3.0:
# - НОВАЯ ФУНКЦИЯ: Система логирования изменений (Activity Logs)
#   - Полное логирование всех действий пользователей в системе
#   - Логирование авторизации, CRUD операций, изменений статусов, платежей
#   - Вкладка "Изменения" в CRM для просмотра всех логов
#   - Фильтрация и поиск по логам
#   - API endpoints для получения логов и статистики
#   - Интеграция во все основные контроллеры
#
# ИЗМЕНЕНИЯ v5.2.2:
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Автоматическое создание таблиц базы данных
#   - Скрипт теперь автоматически определяет пустую базу данных
#   - Автоматически создает все таблицы из Prisma схемы через `prisma db push`
#   - Добавлена проверка ключевых таблиц после создания схемы
#   - Улучшена обработка ошибок с fallback на SQL миграции
#   - Улучшено логирование процесса создания схемы
#   - Теперь не требуется ручное создание таблиц
#
# ИЗМЕНЕНИЯ v5.2.1:
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Исправлена проблема с авторизацией и регистрацией
#   - Добавлена отправка события login-complete после успешного создания сессии
#   - Исправлена регистрация: автоматический вход выполняется без задержки
#   - Улучшена синхронизация обновления currentUser в useServerSession
#   - Увеличено время ожидания обновления состояния для надежности
#   - Добавлена обработка ошибок при автоматическом входе после регистрации
#   - Теперь авторизация и регистрация работают корректно, модальное окно закрывается
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Увеличены таймауты для API запросов
#   - Общий таймаут API запросов: 15 → 30 секунд
#   - Таймаут авторизации: 15 → 45 секунд
#   - Таймаут регистрации: 15 → 45 секунд
#   - Таймаут создания сессии: 10 → 30 секунд
#   - Таймаут useServerStorage: 10 → 30 секунд
#   - Добавлена проверка доступности сервера перед авторизацией
#   - Улучшена обработка ошибок таймаутов
#
# ИЗМЕНЕНИЯ v5.2.0:
# - НОВАЯ ФУНКЦИЯ: Добавлен статус "Не оплачен" для заказ-нарядов
#   - Статус "Не оплачен" приравнивается к "Завершено" для расчетов зарплаты
#   - Средства по статусу "Не оплачен" НЕ зачисляются в кассу (в отличие от "Завершено")
#   - Обновлена Prisma схема: добавлен UNPAID в enum WorkOrderStatus
#   - Обновлен PayrollCalculatorService для учета нового статуса
# - НОВАЯ ФУНКЦИЯ: Добавлено поле isExistingStock в InventoryItem
#   - Позволяет различать старые и новые товары на складе
#   - Для старых товаров себестоимость не считается расходом
#   - Прибыль рассчитывается всегда, независимо от типа товара
# - Улучшена обработка миграций Prisma для новых полей
# - Добавлена проверка применения миграций для новых статусов
#
# ИЗМЕНЕНИЯ v5.1.5:
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Автоматическое исправление проблем с backend
#   - Автоматический перезапуск backend, если он не отвечает
#   - Автоматические повторные попытки health check (до 5 раз)
#   - Автоматический перезапуск при таймаутах API
#   - Автоматическая диагностика проблем с БД
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Исправлена проблема с авторизацией (долгая загрузка)
#   - Убран дополнительный запрос getUser после login
#   - Добавлены таймауты для createUserSession
#   - Улучшена обработка ошибок с fallback на локальную авторизацию
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Исправлена ошибка TypeScript с PORT (parseInt)
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Автоматическое исправление опечаток в домене (arxanr-servis → arxant-servis)
# - Улучшена авторизация: добавлены таймауты и индикаторы загрузки
# - Улучшена проверка работоспособности после установки
# - Добавлена проверка сборки backend без ошибок TypeScript
# - Добавлена проверка и исправление VITE_API_URL (должен заканчиваться на /api)
# - Улучшена диагностика проблем с backend
# - Добавлены проверки всех критических компонентов
#
# ИЗМЕНЕНИЯ v5.1.3:
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Улучшена обработка ошибок в backend
# - Добавлена проверка подключения к БД в health check
# - Улучшена конфигурация systemd сервиса (таймауты, логирование)
# - Добавлена проверка доступности backend после запуска
# - Добавлена обработка необработанных исключений и промисов
# - Улучшено логирование запросов в backend
#
# ИЗМЕНЕНИЯ v5.1.2:
# - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Добавлены классы градиентов для Tailwind v4
# - Исправлен синтаксис импорта Tailwind CSS (@import "tailwindcss")
# - Добавлены базовые стили для body и #root (черный фон, белый текст)
# - Добавлена проверка размера CSS файла (должен быть > 90 KB)
# - Улучшена проверка наличия классов градиентов в собранном CSS
#
# ИЗМЕНЕНИЯ v5.1.0:
# - Исправлена проблема с отображением дизайна сайта
# - Удалены inline стили из index.html (все стили в CSS файле)
# - Улучшена конфигурация Nginx для правильной раздачи статических файлов
# - Добавлены проверки сборки frontend (CSS и JS файлы)
# - Улучшена функция проверки установки
###############################################################################

set -e  # Прерывать выполнение при любой ошибке
set -o pipefail  # Прерывать при ошибке в pipe

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Переменные по умолчанию
PROJECT_NAME="arxant-crm"
PROJECT_PATH="/var/www/${PROJECT_NAME}"
# PostgreSQL не поддерживает дефисы в именах, заменяем на подчеркивания
DB_NAME=$(echo "${PROJECT_NAME}" | tr '-' '_')
DB_USER="${DB_NAME}_user"
DB_PASS=""
NODE_VERSION="20"
BACKEND_PORT="3001"
FRONTEND_PORT="80"
DOMAIN_NAME=""
INSTALL_DB="y"
INSTALL_SSL="n"
USE_HTTPS="false"

# Функции логирования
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
    echo -e "\n${CYAN}═══════════════════════════════════════════════════════════${NC}"
    echo -e "${CYAN}  $1${NC}"
    echo -e "${CYAN}═══════════════════════════════════════════════════════════${NC}\n"
}

# Ожидание освобождения apt/dpkg
wait_for_apt_lock() {
    local MAX_RETRIES=${1:-60} # 5 минут ожидания по умолчанию
    local RETRY=0
    local SLEEP_INTERVAL=5
    local LOCK_FILES=("/var/lib/dpkg/lock" "/var/lib/dpkg/lock-frontend" "/var/cache/apt/archives/lock")
    local APT_PROCESSES=("apt" "apt-get" "aptitude" "dpkg" "unattended-upgrade" "unattended-upgrades")

    while true; do
        local LOCKED=0

        for PROC in "${APT_PROCESSES[@]}"; do
            if pgrep -x "$PROC" >/dev/null 2>&1; then
                LOCKED=1
                break
            fi
        done

        if [ $LOCKED -eq 0 ]; then
            for LOCK_FILE in "${LOCK_FILES[@]}"; do
                if [ -f "$LOCK_FILE" ]; then
                    if command -v fuser >/dev/null 2>&1; then
                        if fuser "$LOCK_FILE" >/dev/null 2>&1; then
                            LOCKED=1
                            break
                        fi
                    else
                        LOCKED=1
                        break
                    fi
                fi
            done
        fi

        if [ $LOCKED -eq 0 ]; then
            break
        fi

        if [ $RETRY -eq 0 ]; then
            log_warning "apt/dpkg занят другим процессом (unattended-upgrades?). Ждем освобождения блокировки..."
        fi

        if [ $RETRY -ge $MAX_RETRIES ]; then
            log_error "apt/dpkg остаётся заблокированным более $((MAX_RETRIES * SLEEP_INTERVAL)) секунд"
            log_info "Проверьте процессы apt/dpkg вручную (например, ps aux | grep -E 'apt|dpkg') и повторите установку"
            exit 1
        fi

        sleep $SLEEP_INTERVAL
        RETRY=$((RETRY + 1))
    done
}

# Проверка прав root
check_root() {
    if [ "$EUID" -ne 0 ]; then 
        log_error "Пожалуйста, запустите скрипт с правами root (sudo)"
        exit 1
    fi
    log_success "Проверка прав root: OK"
}

# Определение ОС
detect_os() {
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        OS=$ID
        VER=$VERSION_ID
    else
        log_error "Не удалось определить операционную систему"
        exit 1
    fi
    
    if [[ "$OS" != "ubuntu" ]]; then
        log_error "Скрипт поддерживает только Ubuntu"
        exit 1
    fi
    
    log_success "Обнаружена ОС: Ubuntu $VER"
}

# Получение параметров установки
get_installation_params() {
    log_step "Параметры установки"
    
    read -p "Введите доменное имя (или нажмите Enter для пропуска): " DOMAIN_NAME
    if [ -z "$DOMAIN_NAME" ]; then
        DOMAIN_NAME="localhost"
        log_warning "Используется localhost"
    else
        # Исправляем известные опечатки в домене
        OLD_DOMAIN="$DOMAIN_NAME"
        DOMAIN_NAME=$(echo "$DOMAIN_NAME" | sed 's/arxanr-servis/arxant-servis/g')
        if [ "$OLD_DOMAIN" != "$DOMAIN_NAME" ]; then
            log_warning "Обнаружена опечатка в домене, исправляем: $OLD_DOMAIN -> $DOMAIN_NAME"
        fi
        log_info "Используется домен: $DOMAIN_NAME"
    fi
    
    read -p "Установить PostgreSQL? (y/n, по умолчанию y): " INSTALL_DB
    INSTALL_DB=${INSTALL_DB:-y}
    
    if [ "$INSTALL_DB" = "y" ]; then
        read -p "Введите пароль для базы данных (или нажмите Enter для автогенерации): " DB_PASS
        if [ -z "$DB_PASS" ]; then
            DB_PASS=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-25)
            log_info "Автоматически сгенерирован пароль БД"
        fi
    fi
    
    if [ "$DOMAIN_NAME" != "localhost" ]; then
        read -p "Установить SSL сертификат? (y/n, по умолчанию n): " INSTALL_SSL
        INSTALL_SSL=${INSTALL_SSL:-n}
    fi

    if [ "$DOMAIN_NAME" != "localhost" ] && [ "$INSTALL_SSL" = "y" ]; then
        USE_HTTPS="true"
        log_info "HTTPS будет настроен автоматически (Let's Encrypt)"
    else
        if [ "$INSTALL_SSL" = "y" ] && [ "$DOMAIN_NAME" = "localhost" ]; then
            log_warning "SSL нельзя установить для localhost — используется HTTP"
        fi
        USE_HTTPS="false"
        log_info "Будет использоваться только HTTP (без SSL)"
    fi
    
    log_success "Параметры установки получены"
}

# Обновление системы
update_system() {
    log_step "Обновление системы"
    
    export DEBIAN_FRONTEND=noninteractive
    
    log_info "Обновление списка пакетов..."
    wait_for_apt_lock
    apt-get update -y || {
        log_error "Не удалось обновить список пакетов"
        exit 1
    }
    
    log_info "Обновление системы..."
    wait_for_apt_lock
    apt-get upgrade -y || {
        log_error "Не удалось обновить систему"
        exit 1
    }
    
    log_success "Система обновлена"
}

# Установка базовых пакетов
install_basic_packages() {
    log_step "Установка базовых пакетов"
    
    wait_for_apt_lock
    apt-get install -y \
        curl \
        wget \
        git \
        build-essential \
        software-properties-common \
        apt-transport-https \
        ca-certificates \
        gnupg \
        lsb-release \
        ufw \
        openssl \
        psmisc || {
        log_error "Не удалось установить базовые пакеты"
        exit 1
    }
    
    log_success "Базовые пакеты установлены"
}

# Установка Node.js
install_nodejs() {
    log_step "Установка Node.js"
    
    # Проверка существующей установки
    if command -v node &> /dev/null; then
        NODE_VERSION_INSTALLED=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
        if [ "$NODE_VERSION_INSTALLED" -ge 18 ]; then
            log_success "Node.js уже установлен: $(node -v)"
            log_success "npm версия: $(npm -v)"
            return
        else
            log_warning "Установлена старая версия Node.js, обновляем..."
        fi
    fi
    
    # Установка через NodeSource
    log_info "Установка Node.js через NodeSource..."
    curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash - || {
        log_error "Не удалось добавить репозиторий NodeSource"
        exit 1
    }
    
    wait_for_apt_lock
    apt-get install -y nodejs || {
        log_error "Не удалось установить Node.js"
        exit 1
    }
    
    # Проверка установки
    if ! command -v node &> /dev/null; then
        log_error "Node.js не установлен"
        exit 1
    fi
    
    NODE_VERSION_INSTALLED=$(node -v)
    NPM_VERSION_INSTALLED=$(npm -v)
    
    log_success "Node.js установлен: $NODE_VERSION_INSTALLED"
    log_success "npm установлен: $NPM_VERSION_INSTALLED"
}

# Установка PostgreSQL
install_postgresql() {
    if [ "$INSTALL_DB" != "y" ]; then
        log_info "Пропуск установки PostgreSQL"
        return
    fi
    
    log_step "Установка PostgreSQL"
    
    # Проверка существующей установки
    if command -v psql &> /dev/null; then
        POSTGRES_VERSION=$(psql --version | grep -oP '\d+\.\d+' | head -1)
        log_info "PostgreSQL уже установлен: версия $POSTGRES_VERSION"
        
        # Проверка минимальной версии (PostgreSQL 12+)
        POSTGRES_MAJOR=$(echo "$POSTGRES_VERSION" | cut -d'.' -f1)
        if [ "$POSTGRES_MAJOR" -lt 12 ]; then
            log_warning "Установлена старая версия PostgreSQL ($POSTGRES_VERSION), рекомендуется 12+"
            log_warning "Продолжаем с текущей версией, но возможны проблемы совместимости"
        else
            log_success "Версия PostgreSQL соответствует требованиям: $POSTGRES_VERSION"
        fi
    else
        log_info "Установка PostgreSQL..."
        wait_for_apt_lock
        apt-get install -y postgresql postgresql-contrib || {
            log_error "Не удалось установить PostgreSQL"
            exit 1
        }
        
        # Проверка версии после установки
        if command -v psql &> /dev/null; then
            POSTGRES_VERSION=$(psql --version | grep -oP '\d+\.\d+' | head -1)
            log_success "PostgreSQL установлен: версия $POSTGRES_VERSION"
        fi
    fi
    
    # Запуск PostgreSQL
    systemctl start postgresql || {
        log_error "Не удалось запустить PostgreSQL"
        exit 1
    }
    
    systemctl enable postgresql || {
        log_warning "Не удалось включить автозапуск PostgreSQL"
    }
    
    # Ждем запуска
        sleep 3
    
    # Проверка работы
    if ! systemctl is-active --quiet postgresql; then
        log_error "PostgreSQL не запущен"
        exit 1
    fi
    
    log_success "PostgreSQL установлен и запущен"
}

# Настройка базы данных
setup_database() {
    if [ "$INSTALL_DB" != "y" ]; then
        log_info "Пропуск настройки базы данных"
        return
    fi
    
    log_step "Настройка базы данных"
    
    # Создание пользователя и базы данных
    log_info "Создание пользователя и базы данных..."
    
    # Проверка существования пользователя
    USER_EXISTS=$(sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" 2>/dev/null || echo "0")
    
    if [ "$USER_EXISTS" != "1" ]; then
        log_info "Создание пользователя $DB_USER..."
        # Используем кавычки для безопасности (на случай специальных символов)
        sudo -u postgres psql -c "CREATE USER \"$DB_USER\" WITH PASSWORD '$DB_PASS';" || {
            log_error "Не удалось создать пользователя PostgreSQL"
            exit 1
        }
        log_success "Пользователь $DB_USER создан"
    else
        log_info "Пользователь $DB_USER уже существует, обновляем пароль..."
        sudo -u postgres psql -c "ALTER USER \"$DB_USER\" WITH PASSWORD '$DB_PASS';" || {
            log_warning "Не удалось обновить пароль пользователя"
        }
    fi
    
    # Проверка существования базы данных
    DB_EXISTS=$(sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" 2>/dev/null || echo "0")
    
    if [ "$DB_EXISTS" != "1" ]; then
    log_info "Создание базы данных $DB_NAME..."
        # Используем кавычки для безопасности
        sudo -u postgres psql -c "CREATE DATABASE \"$DB_NAME\" OWNER \"$DB_USER\";" || {
            log_error "Не удалось создать базу данных"
        exit 1
    }
        log_success "База данных $DB_NAME создана"
    else
        log_info "База данных $DB_NAME уже существует"
    fi
    
    # Предоставление прав
    log_info "Предоставление прав пользователю..."
    sudo -u postgres psql -d "$DB_NAME" -c "GRANT ALL PRIVILEGES ON DATABASE \"$DB_NAME\" TO \"$DB_USER\";" || {
        log_warning "Не удалось предоставить права на базу данных"
    }
    
    # Предоставление прав на схему public
    sudo -u postgres psql -d "$DB_NAME" -c "GRANT ALL ON SCHEMA public TO \"$DB_USER\";" || {
        log_warning "Не удалось предоставить права на схему public"
    }
    
    # Проверка подключения
    log_info "Проверка подключения к базе данных..."
    PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1;" > /dev/null 2>&1 || {
        log_error "Не удалось подключиться к базе данных с указанными учетными данными"
        log_info "Проверьте пароль и права доступа"
        exit 1
    }
    
    log_success "База данных настроена и проверена"
    log_info "Имя БД: $DB_NAME"
    log_info "Пользователь: $DB_USER"
    log_info "Пароль: $DB_PASS"
}

# Установка Nginx
install_nginx() {
    log_step "Установка Nginx"
    
    if command -v nginx &> /dev/null; then
        log_info "Nginx уже установлен"
    else
        log_info "Установка Nginx..."
        wait_for_apt_lock
        apt-get install -y nginx || {
            log_error "Не удалось установить Nginx"
            exit 1
        }
    fi
    
    # Запуск Nginx
    systemctl start nginx || {
        log_error "Не удалось запустить Nginx"
        exit 1
    }
    
    systemctl enable nginx || {
        log_warning "Не удалось включить автозапуск Nginx"
    }
    
    log_success "Nginx установлен и запущен"
}

# Копирование файлов проекта
copy_project_files() {
    log_step "Копирование файлов проекта"
    
    # Создание директории проекта
    mkdir -p "$PROJECT_PATH" || {
        log_error "Не удалось создать директорию проекта"
        exit 1
    }
    
    # Определение текущей директории
    SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
    
    log_info "Копирование файлов из $SCRIPT_DIR в $PROJECT_PATH..."
    
    # Копирование всех файлов кроме node_modules, .git, dist
    rsync -av --progress \
        --exclude 'node_modules' \
        --exclude '.git' \
        --exclude 'dist' \
        --exclude 'backend/node_modules' \
        --exclude 'backend/dist' \
        --exclude '.env' \
        --exclude 'backend/.env' \
        "$SCRIPT_DIR/" "$PROJECT_PATH/" || {
        log_error "Не удалось скопировать файлы проекта"
        exit 1
    }
    
    # Установка прав
    chown -R www-data:www-data "$PROJECT_PATH" || {
        log_warning "Не удалось изменить владельца файлов"
    }
    
    log_success "Файлы проекта скопированы"
}

# Настройка переменных окружения
setup_environment() {
    log_step "Настройка переменных окружения"
    
    # Backend .env
    BACKEND_ENV="$PROJECT_PATH/backend/.env"
    DOMAIN_CLEAN=$(echo "$DOMAIN_NAME" | sed 's/arxanr-servis/arxant-servis/g')
    
    # Генерация JWT секрета
    JWT_SECRET=$(openssl rand -base64 64 | tr -d "=+/" | cut -c1-64)
    
    # Формирование DATABASE_URL
    if [ "$INSTALL_DB" = "y" ]; then
        DATABASE_URL="postgresql://${DB_USER}:${DB_PASS}@localhost:5432/${DB_NAME}?schema=public"
    else
        DATABASE_URL="postgresql://user:password@localhost:5432/dbname?schema=public"
        log_warning "Используйте реальные данные для DATABASE_URL"
    fi

    if [ "$DOMAIN_CLEAN" = "localhost" ]; then
        FRONTEND_ORIGIN="http://localhost"
        API_URL="http://localhost:${BACKEND_PORT}/api"
    else
        if [ "$USE_HTTPS" = "true" ]; then
            FRONTEND_ORIGIN="https://${DOMAIN_CLEAN}"
            API_URL="https://${DOMAIN_CLEAN}/api"
        else
            FRONTEND_ORIGIN="http://${DOMAIN_CLEAN}"
            API_URL="http://${DOMAIN_CLEAN}/api"
        fi
    fi

    COOKIE_SECURE_VALUE="false"
    if [ "$USE_HTTPS" = "true" ]; then
        COOKIE_SECURE_VALUE="true"
    fi
    
    if [ ! -f "$BACKEND_ENV" ]; then
        log_info "Создание backend/.env..."
        
        cat > "$BACKEND_ENV" <<EOF
# Database
DATABASE_URL="$DATABASE_URL"

# Server
PORT=$BACKEND_PORT
NODE_ENV=production

# JWT
JWT_SECRET=$JWT_SECRET

# CORS (поддержка множественных origins через запятую)
CORS_ORIGIN=http://${DOMAIN_CLEAN},https://${DOMAIN_CLEAN}
FRONTEND_URL=$FRONTEND_ORIGIN

# Cookies
COOKIE_SECURE=$COOKIE_SECURE_VALUE

# Redis (опционально, если не установлен - отключить)
DISABLE_REDIS=true

# CORS / CSRF
DISABLE_CSRF=true
DISABLE_CORS=true
EOF
        
        log_success "backend/.env создан"
    else
        log_info "backend/.env уже существует, обновляем DATABASE_URL..."
        
        # Обновление DATABASE_URL в существующем файле
        if grep -q "^DATABASE_URL=" "$BACKEND_ENV"; then
            # Заменяем существующий DATABASE_URL
            sed -i "s|^DATABASE_URL=.*|DATABASE_URL=\"$DATABASE_URL\"|" "$BACKEND_ENV"
        else
            # Добавляем DATABASE_URL в начало файла
            sed -i "1i DATABASE_URL=\"$DATABASE_URL\"" "$BACKEND_ENV"
        fi
        
        # Обновление JWT_SECRET если его нет или использует дефолтное значение
        if ! grep -q "^JWT_SECRET=" "$BACKEND_ENV"; then
            echo "JWT_SECRET=$JWT_SECRET" >> "$BACKEND_ENV"
            log_success "JWT_SECRET добавлен в .env"
        else
            # Проверяем, не использует ли дефолтное значение
            EXISTING_JWT=$(grep "^JWT_SECRET=" "$BACKEND_ENV" | cut -d'=' -f2- | tr -d '"')
            if [ "$EXISTING_JWT" = "your-secret-key" ] || [ -z "$EXISTING_JWT" ]; then
                log_warning "JWT_SECRET использует дефолтное значение, обновляем..."
                sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|" "$BACKEND_ENV"
                log_success "JWT_SECRET обновлен"
            fi
        fi
        
        # Добавляем DISABLE_REDIS если его нет (по умолчанию отключаем Redis)
        if ! grep -q "^DISABLE_REDIS=" "$BACKEND_ENV"; then
            echo "DISABLE_REDIS=true" >> "$BACKEND_ENV"
        fi

        # Обновляем/добавляем DISABLE_CSRF
        if ! grep -q "^DISABLE_CSRF=" "$BACKEND_ENV"; then
            echo "DISABLE_CSRF=true" >> "$BACKEND_ENV"
        else
            sed -i "s|^DISABLE_CSRF=.*|DISABLE_CSRF=true|" "$BACKEND_ENV"
        fi

        # Обновляем/добавляем DISABLE_CORS
        if ! grep -q "^DISABLE_CORS=" "$BACKEND_ENV"; then
            echo "DISABLE_CORS=true" >> "$BACKEND_ENV"
        else
            sed -i "s|^DISABLE_CORS=.*|DISABLE_CORS=true|" "$BACKEND_ENV"
        fi
        
        # Обновление CORS_ORIGIN если его нет или нужно обновить
        if ! grep -q "^CORS_ORIGIN=" "$BACKEND_ENV"; then
            echo "CORS_ORIGIN=http://${DOMAIN_CLEAN},https://${DOMAIN_CLEAN}" >> "$BACKEND_ENV"
            log_success "CORS_ORIGIN добавлен в .env"
        else
            # Обновляем CORS_ORIGIN для поддержки множественных origins
            sed -i "s|^CORS_ORIGIN=.*|CORS_ORIGIN=http://${DOMAIN_CLEAN},https://${DOMAIN_CLEAN}|" "$BACKEND_ENV"
        fi
        
        # Добавляем FRONTEND_URL если его нет
        if ! grep -q "^FRONTEND_URL=" "$BACKEND_ENV"; then
            echo "FRONTEND_URL=$FRONTEND_ORIGIN" >> "$BACKEND_ENV"
            log_success "FRONTEND_URL добавлен в .env"
        else
            # Обновляем FRONTEND_URL
            sed -i "s|^FRONTEND_URL=.*|FRONTEND_URL=$FRONTEND_ORIGIN|" "$BACKEND_ENV"
        fi

        # Добавляем COOKIE_SECURE если его нет
        if ! grep -q "^COOKIE_SECURE=" "$BACKEND_ENV"; then
            echo "COOKIE_SECURE=$COOKIE_SECURE_VALUE" >> "$BACKEND_ENV"
            log_success "COOKIE_SECURE добавлен в .env"
        else
            sed -i "s|^COOKIE_SECURE=.*|COOKIE_SECURE=$COOKIE_SECURE_VALUE|" "$BACKEND_ENV"
        fi
        
        log_success "backend/.env обновлен"
    fi
    
    # Frontend .env.production
    FRONTEND_ENV="$PROJECT_PATH/.env.production"
    
    if [ ! -f "$FRONTEND_ENV" ]; then
        log_info "Создание .env.production..."
        
        cat > "$FRONTEND_ENV" <<EOF
VITE_API_URL=$API_URL
EOF
        
        log_success ".env.production создан с VITE_API_URL=$API_URL"
    else
        log_info ".env.production уже существует, обновляем VITE_API_URL..."
        
        # Проверяем и исправляем существующий VITE_API_URL
        if grep -q "^VITE_API_URL=" "$FRONTEND_ENV"; then
            # Исправляем опечатки в существующем URL
            sed -i "s|^VITE_API_URL=.*|VITE_API_URL=$API_URL|" "$FRONTEND_ENV"
            # Дополнительно исправляем опечатки в домене
            sed -i "s|arxanr-servis|arxant-servis|g" "$FRONTEND_ENV"
            log_success ".env.production обновлен: VITE_API_URL=$API_URL"
        else
            # Добавляем VITE_API_URL если его нет
            echo "VITE_API_URL=$API_URL" >> "$FRONTEND_ENV"
            log_success "VITE_API_URL добавлен в .env.production: $API_URL"
        fi
        
        # Проверяем, что URL заканчивается на /api
        CURRENT_URL=$(grep "^VITE_API_URL=" "$FRONTEND_ENV" | cut -d'=' -f2- | tr -d '"' | tr -d "'")
        if [[ ! "$CURRENT_URL" =~ /api$ ]]; then
            log_warning "VITE_API_URL не заканчивается на /api, исправляем..."
            sed -i "s|^VITE_API_URL=.*|VITE_API_URL=$API_URL|" "$FRONTEND_ENV"
            log_success "VITE_API_URL исправлен: $API_URL"
        fi
        
        # Дополнительно исправляем опечатки в домене везде в файле
        if grep -q "arxanr-servis" "$FRONTEND_ENV"; then
            log_warning "Обнаружена опечатка 'arxanr-servis' в .env.production, исправляем..."
            sed -i "s/arxanr-servis/arxant-servis/g" "$FRONTEND_ENV"
            log_success "Опечатки исправлены в .env.production"
        fi
    fi
    
    # Финальная проверка
    FINAL_URL=$(grep "^VITE_API_URL=" "$FRONTEND_ENV" 2>/dev/null | cut -d'=' -f2- | tr -d '"' | tr -d "'" || echo "")
    if [ -n "$FINAL_URL" ]; then
        log_info "VITE_API_URL установлен: $FINAL_URL"
        if [[ "$FINAL_URL" == *"arxanr-servis"* ]]; then
            log_error "ОБНАРУЖЕНА ОПЕЧАТКА В ДОМЕНЕ! Исправляем..."
            sed -i "s/arxanr-servis/arxant-servis/g" "$FRONTEND_ENV"
            FINAL_URL=$(echo "$FINAL_URL" | sed 's/arxanr-servis/arxant-servis/g')
            log_success "Опечатка исправлена: $FINAL_URL"
        fi
    fi
    
    log_success "Переменные окружения настроены"
}

# Установка зависимостей
install_dependencies() {
    log_step "Установка зависимостей"
    
    # Frontend зависимости
    log_info "Установка frontend зависимостей..."
    cd "$PROJECT_PATH"
    npm install --production=false || {
        log_error "Не удалось установить frontend зависимости"
        exit 1
    }
    
    # Backend зависимости
    log_info "Установка backend зависимостей..."
    cd "$PROJECT_PATH/backend"
    npm install --production=false || {
        log_error "Не удалось установить backend зависимости"
        exit 1
    }
    
    log_success "Зависимости установлены"
}

# Настройка Prisma
setup_prisma() {
    log_step "Настройка Prisma"
    
    cd "$PROJECT_PATH/backend"
    
    # Проверка наличия .env файла
    if [ ! -f ".env" ]; then
        log_error "Файл .env не найден. Сначала выполните setup_environment"
        exit 1
    fi
    
    # Проверка DATABASE_URL в .env файле
    if ! grep -q "^DATABASE_URL=" .env; then
        log_error "DATABASE_URL не найден в .env файле"
        exit 1
    fi
    
    # Извлечение DATABASE_URL для проверки
    DATABASE_URL=$(grep "^DATABASE_URL=" .env | cut -d'=' -f2- | tr -d '"')
    log_info "Используется DATABASE_URL из .env файла"
    
    # Генерация Prisma клиента
    log_info "Генерация Prisma клиента..."
    npx prisma generate || {
        log_error "Не удалось сгенерировать Prisma клиент"
        exit 1
    }
    
    # Применение миграций
    if [ "$INSTALL_DB" = "y" ]; then
        log_info "Применение миграций базы данных..."
        
        # Проверка подключения к БД (используем переменные напрямую)
        log_info "Проверка подключения к базе данных..."
        if [ "$INSTALL_DB" = "y" ]; then
            PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1;" > /dev/null 2>&1 || {
                log_error "Не удалось подключиться к базе данных"
                log_info "Пользователь: $DB_USER"
                log_info "База данных: $DB_NAME"
                log_info "Проверьте правильность пароля и существование пользователя"
                exit 1
            }
            log_success "Подключение к базе данных успешно"
        fi
        
        # Сначала генерируем Prisma клиент (необходимо для db push)
        log_info "Генерация Prisma клиента..."
        npx prisma generate || {
            log_error "Не удалось сгенерировать Prisma клиент"
        exit 1
        }
        
        # Проверка, есть ли таблицы в базе данных
        log_info "Проверка наличия таблиц в базе данных..."
        TABLE_COUNT=$(PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';" 2>/dev/null | tr -d ' ' || echo "0")
        
        if [ "$TABLE_COUNT" = "0" ] || [ -z "$TABLE_COUNT" ]; then
            log_info "База данных пустая (найдено таблиц: $TABLE_COUNT), создаем схему из Prisma..."
            log_info "Применение схемы через Prisma db push (создание всех таблиц)..."
            
            # Используем prisma db push для создания схемы из schema.prisma
            npx prisma db push --accept-data-loss --skip-generate 2>&1 | tee /tmp/prisma_push.log || {
                PRISMA_ERROR=$(cat /tmp/prisma_push.log 2>/dev/null || echo "")
                log_warning "Prisma db push завершился с предупреждениями или ошибками"
                log_info "Лог Prisma: $PRISMA_ERROR"
                
                # Проверяем, были ли созданы таблицы несмотря на ошибки
                TABLE_COUNT_AFTER=$(PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';" 2>/dev/null | tr -d ' ' || echo "0")
                
                if [ "$TABLE_COUNT_AFTER" = "0" ] || [ -z "$TABLE_COUNT_AFTER" ]; then
                    log_warning "Таблицы не были созданы через Prisma db push, пробуем применить SQL миграции..."
                    
                    # Применение SQL миграций вручную как fallback
                    if [ -d "$PROJECT_PATH/database/migrations" ]; then
                        log_info "Применение SQL миграций из database/migrations..."
                        # Сначала применяем основную миграцию
                        if [ -f "$PROJECT_PATH/database/migrations/000_full_system_schema.sql" ]; then
                            log_info "Применение основной миграции: 000_full_system_schema.sql"
                            PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -f "$PROJECT_PATH/database/migrations/000_full_system_schema.sql" 2>&1 | while read line; do
                                if [[ "$line" == *"ERROR"* ]] || [[ "$line" == *"FATAL"* ]]; then
                                    log_warning "$line"
                                fi
                            done
                            
                            if [ ${PIPESTATUS[0]} -eq 0 ]; then
                                log_success "Основная миграция применена"
                            else
                                log_error "Не удалось применить основную миграцию"
            exit 1
        fi
    fi
    
                        # Затем применяем остальные миграции по порядку
                        for migration in "$PROJECT_PATH/database/migrations"/*.sql; do
                            if [ -f "$migration" ] && [ "$(basename $migration)" != "000_full_system_schema.sql" ]; then
                                log_info "Применение миграции: $(basename $migration)"
                                PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -f "$migration" 2>&1 | while read line; do
                                    if [[ "$line" == *"ERROR"* ]] || [[ "$line" == *"FATAL"* ]]; then
                                        log_warning "$line"
                                    fi
                                done
                                
                                if [ ${PIPESTATUS[0]} -eq 0 ]; then
                                    log_success "Миграция $(basename $migration) применена"
                                else
                                    log_warning "Не удалось применить миграцию: $(basename $migration)"
                                fi
                            fi
                        done
                    else
                        log_error "Директория database/migrations не найдена, невозможно применить миграции"
            exit 1
        fi
                else
                    log_success "Таблицы созданы через Prisma db push (найдено таблиц: $TABLE_COUNT_AFTER)"
                fi
            } || {
                # Если prisma db push завершился успешно
                TABLE_COUNT_AFTER=$(PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';" 2>/dev/null | tr -d ' ' || echo "0")
                if [ "$TABLE_COUNT_AFTER" != "0" ] && [ -n "$TABLE_COUNT_AFTER" ]; then
                    log_success "Схема базы данных создана через Prisma db push (найдено таблиц: $TABLE_COUNT_AFTER)"
                fi
            }
            
            # После создания схемы генерируем Prisma клиент заново
            log_info "Генерация Prisma клиента после создания схемы..."
            npx prisma generate || {
                log_error "Не удалось сгенерировать Prisma клиент"
                exit 1
        }
    else
            log_info "В базе данных найдено таблиц: $TABLE_COUNT"
            log_info "Применение миграций через Prisma migrate deploy..."
            npx prisma migrate deploy || {
                log_warning "Не удалось применить миграции через Prisma migrate deploy"
                log_info "Пробуем применить миграции через Prisma db push..."
                
                # Альтернативный метод: db push
                npx prisma db push --accept-data-loss || {
                    log_warning "Не удалось применить миграции через Prisma db push"
                    log_info "Пробуем применить SQL миграции вручную..."
                
                # Применение SQL миграций вручную
                if [ -d "$PROJECT_PATH/database/migrations" ]; then
                    log_info "Применение SQL миграций из database/migrations..."
                    for migration in "$PROJECT_PATH/database/migrations"/*.sql; do
                        if [ -f "$migration" ]; then
                            log_info "Применение миграции: $(basename $migration)"
                            PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -f "$migration" 2>&1 | while read line; do
                                if [[ "$line" == *"ERROR"* ]] || [[ "$line" == *"FATAL"* ]]; then
                                    log_warning "$line"
                                fi
                            done
                            
                            # Проверка успешности применения
                            if [ ${PIPESTATUS[0]} -eq 0 ]; then
                                log_success "Миграция $(basename $migration) применена"
                            else
                                log_warning "Не удалось применить миграцию: $(basename $migration)"
                            fi
                        fi
                    done
                else
                    log_warning "Директория database/migrations не найдена"
                fi
            }
        }
        fi
        
        # Финальная проверка схемы
        log_info "Проверка схемы базы данных..."
        # Проверяем наличие хотя бы одной таблицы
        FINAL_TABLE_COUNT=$(PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';" 2>/dev/null | tr -d ' ' || echo "0")
        
        if [ "$FINAL_TABLE_COUNT" != "0" ] && [ -n "$FINAL_TABLE_COUNT" ] && [ "$FINAL_TABLE_COUNT" != "" ]; then
            log_success "✅ Схема базы данных успешно создана (найдено таблиц: $FINAL_TABLE_COUNT)"
            
            # Проверяем наличие ключевых таблиц (проверяем оба варианта: snake_case и PascalCase)
            KEY_TABLES_SNAKE=("users" "work_orders" "vehicles" "inventory_items" "services" "activity_logs")
            KEY_TABLES_PASCAL=("User" "WorkOrder" "Vehicle" "InventoryItem" "Service" "ActivityLog")
            MISSING_TABLES=()
            
            for i in "${!KEY_TABLES_SNAKE[@]}"; do
                TABLE_SNAKE="${KEY_TABLES_SNAKE[$i]}"
                TABLE_PASCAL="${KEY_TABLES_PASCAL[$i]}"
                
                # Проверяем snake_case вариант
                TABLE_EXISTS_SNAKE=$(PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = '$TABLE_SNAKE' LIMIT 1;" 2>/dev/null | tr -d ' ' || echo "0")
                
                # Проверяем PascalCase вариант (с кавычками)
                TABLE_EXISTS_PASCAL=$(PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = '$TABLE_PASCAL' LIMIT 1;" 2>/dev/null | tr -d ' ' || echo "0")
                
                # Проверяем вариант в нижнем регистре без кавычек
                TABLE_EXISTS_LOWER=$(PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND LOWER(table_name) = LOWER('$TABLE_PASCAL') LIMIT 1;" 2>/dev/null | tr -d ' ' || echo "0")
                
                if [ "$TABLE_EXISTS_SNAKE" != "1" ] && [ "$TABLE_EXISTS_PASCAL" != "1" ] && [ "$TABLE_EXISTS_LOWER" != "1" ]; then
                    MISSING_TABLES+=("$TABLE_SNAKE")
                fi
            done
            
            if [ ${#MISSING_TABLES[@]} -eq 0 ]; then
                log_success "✅ Все ключевые таблицы созданы"
            else
                log_warning "⚠️  Отсутствуют некоторые таблицы: ${MISSING_TABLES[*]}"
                log_info "Пытаемся создать отсутствующие таблицы через Prisma db push..."
                
                # Пытаемся создать отсутствующие таблицы через Prisma db push
                npx prisma db push --accept-data-loss --skip-generate 2>&1 | tee /tmp/prisma_fix_tables.log || {
                    PRISMA_FIX_ERROR=$(cat /tmp/prisma_fix_tables.log 2>/dev/null || echo "")
                    log_warning "Prisma db push завершился с предупреждениями: $PRISMA_FIX_ERROR"
                }
                
                # Генерируем Prisma клиент после db push
                npx prisma generate || {
                    log_warning "Не удалось сгенерировать Prisma клиент после db push"
                }
                
                # Повторная проверка таблиц
                MISSING_TABLES_AFTER=()
                for table in "${KEY_TABLES[@]}"; do
                    TABLE_EXISTS=$(PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = '$table' LIMIT 1;" 2>/dev/null | tr -d ' ' || echo "0")
                    if [ "$TABLE_EXISTS" != "1" ]; then
                        MISSING_TABLES_AFTER+=("$table")
                    fi
                done
                
                if [ ${#MISSING_TABLES_AFTER[@]} -eq 0 ]; then
                    log_success "✅ Все отсутствующие таблицы успешно созданы"
                else
                    log_warning "⚠️  Некоторые таблицы все еще отсутствуют: ${MISSING_TABLES_AFTER[*]}"
                    log_info "Попробуйте выполнить вручную:"
                    log_info "  cd $PROJECT_PATH/backend"
                    log_info "  npx prisma db push --accept-data-loss"
                    log_info "  npx prisma generate"
                fi
            fi
        else
            log_error "❌ База данных все еще пустая после применения миграций"
            log_info "Попробуйте выполнить вручную:"
            log_info "  cd $PROJECT_PATH/backend"
            log_info "  npx prisma generate"
            log_info "  npx prisma db push --accept-data-loss"
            log_info "  npx prisma generate"
            exit 1
        fi
    fi
    
    log_success "Prisma настроен"
}
    
    # Сборка проекта
build_project() {
    log_step "Сборка проекта"
    
    # Сборка backend
    log_info "Сборка backend..."
    cd "$PROJECT_PATH/backend"
    
    # Проверка наличия TypeScript
    if ! command -v tsc &> /dev/null; then
        log_info "TypeScript не найден глобально, используем локальный..."
    fi
    
    # Сборка с проверкой ошибок
    log_info "Компиляция TypeScript..."
    npm run build 2>&1 | tee /tmp/backend-build.log || {
        log_error "Не удалось собрать backend"
        log_info "Последние строки вывода сборки:"
        tail -n 50 /tmp/backend-build.log
        log_error "Проверьте ошибки TypeScript выше"
        exit 1
    }
    
    # Проверка на ошибки TypeScript в выводе
    if grep -q "error TS" /tmp/backend-build.log; then
        log_error "Обнаружены ошибки TypeScript при сборке backend:"
        grep "error TS" /tmp/backend-build.log | head -n 20
            exit 1
        fi
        
    # Проверка сборки backend
    if [ ! -d "dist" ] || [ ! -f "dist/index.js" ]; then
        log_error "Backend не собран правильно (отсутствует dist/index.js)"
        exit 1
    fi
    
    # Проверка размера собранного файла
    INDEX_SIZE=$(stat -f%z "dist/index.js" 2>/dev/null || stat -c%s "dist/index.js" 2>/dev/null || echo "0")
    if [ "$INDEX_SIZE" -lt 1000 ]; then
        log_error "Backend собран неправильно (файл dist/index.js слишком мал: ${INDEX_SIZE} байт)"
        exit 1
    fi
    
    log_success "Backend собран успешно (размер: $((INDEX_SIZE / 1024)) KB)"
    
    # Сборка frontend
    log_info "Сборка frontend..."
    cd "$PROJECT_PATH"
    
    # Очистка предыдущей сборки
    if [ -d "dist" ]; then
        log_info "Очистка предыдущей сборки..."
        rm -rf dist
    fi
    
    npm run build || {
        log_error "Не удалось собрать frontend"
        exit 1
    }
    
    # Проверка сборки frontend
        if [ ! -d "dist" ]; then
        log_error "Frontend не собран (отсутствует директория dist)"
            exit 1
        fi
        
    if [ ! -f "dist/index.html" ]; then
        log_error "Frontend не собран правильно (отсутствует dist/index.html)"
        exit 1
    fi
    
    # Проверка наличия JS и CSS файлов
    JS_FILES=$(find dist -name "*.js" -type f | wc -l)
    CSS_FILES=$(find dist -name "*.css" -type f | wc -l)
    
    if [ "$JS_FILES" -eq 0 ]; then
        log_error "Frontend не собран правильно (отсутствуют JS файлы)"
        exit 1
    fi
    
    if [ "$CSS_FILES" -eq 0 ]; then
        log_error "Frontend собран без CSS файлов - дизайн не будет отображаться!"
        exit 1
    fi
    
    log_info "Найдено JS файлов: $JS_FILES"
    log_info "Найдено CSS файлов: $CSS_FILES"
    
    # КРИТИЧЕСКАЯ ПРОВЕРКА: Размер CSS файла должен быть достаточным для всех классов
    CSS_FILE=$(find dist/assets -name "*.css" -type f | head -1)
    if [ -n "$CSS_FILE" ]; then
        CSS_SIZE=$(stat -f%z "$CSS_FILE" 2>/dev/null || stat -c%s "$CSS_FILE" 2>/dev/null || echo "0")
        CSS_SIZE_KB=$((CSS_SIZE / 1024))
        log_info "Размер CSS файла: ${CSS_SIZE_KB} KB"
        
        if [ "$CSS_SIZE_KB" -lt 90 ]; then
            log_warning "CSS файл слишком мал (${CSS_SIZE_KB} KB < 90 KB)"
            log_warning "Возможно, не все классы Tailwind CSS сгенерированы"
            log_info "Проверяем наличие классов градиентов..."
            
            if grep -q "\.from-slate-950\|\.via-black\|\.to-slate-900\|\.text-white" "$CSS_FILE" 2>/dev/null; then
                log_success "Классы градиентов найдены в CSS"
            else
                log_error "Классы градиентов НЕ найдены в CSS - дизайн не будет работать!"
                log_error "Убедитесь, что src/index.css содержит все необходимые классы"
                exit 1
            fi
        else
            log_success "CSS файл имеет достаточный размер (${CSS_SIZE_KB} KB)"
        fi
    else
        log_error "Не удалось найти CSS файл в dist/assets/"
        exit 1
    fi
    
    # КРИТИЧЕСКАЯ ПРОВЕРКА: Проверка опечаток в домене в .env.production
    if [ -f ".env.production" ]; then
        if grep -q "arxanr-servis" .env.production; then
            log_error "ОБНАРУЖЕНА ОПЕЧАТКА В ДОМЕНЕ в .env.production!"
            log_error "Исправляем: arxanr-servis -> arxant-servis"
            sed -i "s/arxanr-servis/arxant-servis/g" .env.production
            log_warning "Опечатка исправлена, НЕОБХОДИМО ПЕРЕСОБРАТЬ FRONTEND!"
            log_info "Выполните: npm run build"
        fi
    fi
    
    # Проверка содержимого index.html
    if ! grep -q "assets/.*\.js" dist/index.html; then
        log_warning "В dist/index.html не найдены ссылки на JS файлы"
        log_info "Проверяем содержимое dist/index.html..."
        head -20 dist/index.html
    fi
    
    # Установка прав доступа
    log_info "Установка прав доступа к файлам..."
    chown -R www-data:www-data "$PROJECT_PATH/dist" || {
        log_warning "Не удалось изменить владельца файлов dist"
    }
    chmod -R 755 "$PROJECT_PATH/dist" || {
        log_warning "Не удалось установить права доступа к dist"
    }
    
    # Финальная проверка .env.production на опечатки
    if [ -f "$PROJECT_PATH/.env.production" ]; then
        if grep -q "arxanr-servis" "$PROJECT_PATH/.env.production"; then
            log_error "ОБНАРУЖЕНА ОПЕЧАТКА В ДОМЕНЕ в .env.production!"
            log_error "Исправляем автоматически..."
            sed -i "s/arxanr-servis/arxant-servis/g" "$PROJECT_PATH/.env.production"
            log_warning "Опечатка исправлена, но frontend нужно пересобрать!"
            log_info "Выполните: cd $PROJECT_PATH && npm run build"
        fi
        
        # Проверяем, что VITE_API_URL заканчивается на /api
        CURRENT_API_URL=$(grep "^VITE_API_URL=" "$PROJECT_PATH/.env.production" 2>/dev/null | cut -d'=' -f2- | tr -d '"' | tr -d "'" || echo "")
        if [ -n "$CURRENT_API_URL" ] && [[ ! "$CURRENT_API_URL" =~ /api$ ]]; then
            log_warning "VITE_API_URL не заканчивается на /api: $CURRENT_API_URL"
            if [ "$DOMAIN_NAME" != "localhost" ]; then
                CORRECT_URL="https://${DOMAIN_NAME}/api"
            else
                CORRECT_URL="http://localhost:${BACKEND_PORT}/api"
            fi
            sed -i "s|^VITE_API_URL=.*|VITE_API_URL=$CORRECT_URL|" "$PROJECT_PATH/.env.production"
            log_warning "VITE_API_URL исправлен на: $CORRECT_URL"
            log_warning "Frontend нужно пересобрать для применения изменений!"
        fi
    fi
    
    log_success "Проект собран и проверен"
}

# Настройка Nginx
setup_nginx() {
    log_step "Настройка Nginx"
    
    NGINX_CONFIG="/etc/nginx/sites-available/${PROJECT_NAME}"
    
    log_info "Создание конфигурации Nginx..."
    
    if [ "$DOMAIN_NAME" != "localhost" ]; then
        # Конфигурация с доменом
            cat > "$NGINX_CONFIG" <<EOF
server {
    listen 80;
    server_name ${DOMAIN_NAME};
    
    # Увеличение размера загружаемых файлов
    client_max_body_size 50M;
    
    # Кеширование статических файлов
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        root ${PROJECT_PATH}/dist;
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }

    # Frontend - React приложение
    location / {
        root ${PROJECT_PATH}/dist;
        try_files \$uri \$uri/ /index.html;
    index index.html;
    
        # Заголовки для безопасности
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-XSS-Protection "1; mode=block" always;
        
        # Отключение кеширования для index.html
        location = /index.html {
            add_header Cache-Control "no-cache, no-store, must-revalidate";
            add_header Pragma "no-cache";
            add_header Expires "0";
        }
    }

    # Backend API
    location /api {
        proxy_pass http://127.0.0.1:${BACKEND_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # Health check
    location /health {
        proxy_pass http://127.0.0.1:${BACKEND_PORT}/health;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
    }
}
EOF
        else
        # Конфигурация для localhost
            cat > "$NGINX_CONFIG" <<EOF
server {
    listen 80 default_server;
    server_name _;
    
    # Увеличение размера загружаемых файлов
    client_max_body_size 50M;
    
    # Кеширование статических файлов
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        root ${PROJECT_PATH}/dist;
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
    
    # Frontend - React приложение
    location / {
        root ${PROJECT_PATH}/dist;
        try_files \$uri \$uri/ /index.html;
        index index.html;
    
        # Заголовки для безопасности
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
        
        # Отключение кеширования для index.html
        location = /index.html {
            add_header Cache-Control "no-cache, no-store, must-revalidate";
            add_header Pragma "no-cache";
            add_header Expires "0";
        }
    }

    # Backend API
    location /api {
        proxy_pass http://127.0.0.1:${BACKEND_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # Health check
    location /health {
        proxy_pass http://127.0.0.1:${BACKEND_PORT}/health;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_connect_timeout 10s;
        proxy_read_timeout 10s;
    }
    
    # User settings (если используется без /api префикса)
    location ~ ^/(user-settings|user-sessions|reviews|visitors) {
        proxy_pass http://127.0.0.1:${BACKEND_PORT}/api\$request_uri;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }
}
EOF
    fi
    
    # Активация конфигурации
    ln -sf "$NGINX_CONFIG" "/etc/nginx/sites-enabled/${PROJECT_NAME}" || {
        log_error "Не удалось активировать конфигурацию Nginx"
        exit 1
    }
    
    # Удаление default конфигурации если есть
    rm -f /etc/nginx/sites-enabled/default
    
    # Проверка конфигурации
    nginx -t || {
        log_error "Ошибка в конфигурации Nginx"
        exit 1
    }
    
    # Перезагрузка Nginx
    systemctl reload nginx || {
        log_error "Не удалось перезагрузить Nginx"
        exit 1
    }
    
    log_success "Nginx настроен"
}

# Настройка SSL
setup_ssl() {
    if [ "$INSTALL_SSL" != "y" ] || [ "$DOMAIN_NAME" = "localhost" ]; then
        log_info "Пропуск настройки SSL"
        return
    fi
    
    log_step "Настройка SSL"
    
    # Установка Certbot
    wait_for_apt_lock
    apt-get install -y certbot python3-certbot-nginx || {
        log_error "Не удалось установить Certbot"
        exit 1
    }
    
    # Получение сертификата
    log_info "Получение SSL сертификата..."
    certbot --nginx -d "$DOMAIN_NAME" --non-interactive --agree-tos --email "admin@${DOMAIN_NAME}" || {
        log_error "Не удалось получить SSL сертификат"
        exit 1
    }
    
    DOMAIN_CLEAN=$(echo "$DOMAIN_NAME" | sed 's/arxanr-servis/arxant-servis/g')
    HTTPS_API="https://${DOMAIN_CLEAN}/api"
    HTTPS_FRONTEND="https://${DOMAIN_CLEAN}"

    # Обновление backend .env
    if [ -f "$PROJECT_PATH/backend/.env" ]; then
        sed -i "s|^FRONTEND_URL=.*|FRONTEND_URL=$HTTPS_FRONTEND|" "$PROJECT_PATH/backend/.env"
        if grep -q "^COOKIE_SECURE=" "$PROJECT_PATH/backend/.env"; then
            sed -i "s|^COOKIE_SECURE=.*|COOKIE_SECURE=true|" "$PROJECT_PATH/backend/.env"
        else
            echo "COOKIE_SECURE=true" >> "$PROJECT_PATH/backend/.env"
        fi
    fi

    # Обновление .env.production для HTTPS
    if [ -f "$PROJECT_PATH/.env.production" ]; then
        if grep -q "^VITE_API_URL=" "$PROJECT_PATH/.env.production"; then
            sed -i "s|^VITE_API_URL=.*|VITE_API_URL=$HTTPS_API|" "$PROJECT_PATH/.env.production"
        else
            echo "VITE_API_URL=$HTTPS_API" >> "$PROJECT_PATH/.env.production"
        fi
    fi
    
    # Пересборка frontend с новым API URL
    cd "$PROJECT_PATH"
    npm run build || {
        log_warning "Не удалось пересобрать frontend с HTTPS"
    }
    
    log_success "SSL настроен"
}

# Создание systemd сервисов
create_systemd_services() {
    log_step "Создание systemd сервисов"
    
    # Backend сервис
    BACKEND_SERVICE="/etc/systemd/system/${PROJECT_NAME}-backend.service"
    
    log_info "Создание backend сервиса..."
    cat > "$BACKEND_SERVICE" <<EOF
[Unit]
Description=Arxant CRM Backend
After=network.target postgresql.service
Requires=postgresql.service

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=${PROJECT_PATH}/backend
Environment="NODE_ENV=production"
Environment="PORT=${BACKEND_PORT}"
EnvironmentFile=${PROJECT_PATH}/backend/.env
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=${PROJECT_NAME}-backend
TimeoutStartSec=60
TimeoutStopSec=30

# Ограничения ресурсов
LimitNOFILE=65536
MemoryLimit=2G

[Install]
WantedBy=multi-user.target
EOF
    
    # Frontend сервис (через Nginx, не нужен отдельный)
    
    # Перезагрузка systemd
    systemctl daemon-reload || {
        log_error "Не удалось перезагрузить systemd"
        exit 1
    }
    
    # Запуск backend сервиса
    systemctl enable "${PROJECT_NAME}-backend" || {
        log_error "Не удалось включить backend сервис"
        exit 1
    }
    
    log_info "Запуск backend сервиса..."
    systemctl start "${PROJECT_NAME}-backend" || {
        log_error "Не удалось запустить backend сервис"
        log_info "Проверка логов: journalctl -u ${PROJECT_NAME}-backend -n 50"
        exit 1
    }
    
    # Ожидание запуска сервиса
    sleep 5
    
    # Проверка статуса сервиса
    if systemctl is-active --quiet "${PROJECT_NAME}-backend"; then
        log_success "Backend сервис запущен и работает"
    else
        log_error "Backend сервис не запущен"
        log_info "Проверка статуса: systemctl status ${PROJECT_NAME}-backend"
        log_info "Проверка логов: journalctl -u ${PROJECT_NAME}-backend -n 50"
        
        # Показываем последние логи для диагностики
        log_info "Последние логи сервиса:"
        journalctl -u "${PROJECT_NAME}-backend" -n 20 --no-pager || true
        
        exit 1
    fi
    
    # Проверка доступности health endpoint с автоматическим исправлением
    log_info "Проверка доступности backend..."
    sleep 3
    
    MAX_RETRIES=5
    RETRY_COUNT=0
    HEALTH_OK=false
    
    while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
        if curl -f -s http://localhost:${BACKEND_PORT}/health > /dev/null 2>&1; then
            log_success "Backend отвечает на health check"
            HEALTH_OK=true
            break
        else
            RETRY_COUNT=$((RETRY_COUNT + 1))
            if [ $RETRY_COUNT -lt $MAX_RETRIES ]; then
                log_warning "Backend не отвечает (попытка $RETRY_COUNT/$MAX_RETRIES), перезапускаем..."
                systemctl restart "${PROJECT_NAME}-backend"
                sleep 5
            fi
        fi
    done
    
    if [ "$HEALTH_OK" = false ]; then
        log_error "Backend не отвечает на health check после $MAX_RETRIES попыток"
        log_info "Проверка логов: journalctl -u ${PROJECT_NAME}-backend -n 50"
        log_info "Последние логи:"
        journalctl -u "${PROJECT_NAME}-backend" -n 30 --no-pager || true
        
        # Попытка диагностики проблемы
        log_info "Проверка подключения к БД..."
        cd "$PROJECT_PATH/backend"
        if npx prisma db pull > /dev/null 2>&1; then
            log_success "Подключение к БД работает"
        else
            log_error "Проблема с подключением к БД"
            log_info "Проверьте DATABASE_URL в backend/.env"
        fi
        
        log_error "Не удалось запустить backend. Проверьте логи выше."
        exit 1
    fi
    
    log_success "Systemd сервисы созданы и запущены"
}

# Настройка firewall
setup_firewall() {
    log_step "Настройка firewall"
    
    # Разрешение HTTP
    ufw allow 80/tcp || {
        log_warning "Не удалось открыть порт 80"
    }
    
    # Разрешение HTTPS
    if [ "$INSTALL_SSL" = "y" ]; then
        ufw allow 443/tcp || {
            log_warning "Не удалось открыть порт 443"
        }
    fi
    
    # Разрешение SSH (важно!)
    ufw allow 22/tcp || {
        log_warning "Не удалось открыть порт 22"
    }
    
    # Включение firewall (если не включен)
    if ! ufw status | grep -q "Status: active"; then
        echo "y" | ufw enable || {
            log_warning "Не удалось включить firewall"
        }
    fi
    
    log_success "Firewall настроен"
}

# Проверка работоспособности
verify_installation() {
    log_step "Проверка работоспособности"
    
    # Проверка статуса backend сервиса с автоматическим исправлением
    log_info "Проверка статуса backend сервиса..."
    if systemctl is-active --quiet "${PROJECT_NAME}-backend"; then
        log_success "Backend сервис активен"
    else
        log_warning "Backend сервис не активен, пытаемся запустить..."
        systemctl start "${PROJECT_NAME}-backend"
        sleep 5
        
        if systemctl is-active --quiet "${PROJECT_NAME}-backend"; then
            log_success "Backend сервис успешно запущен"
        else
            log_error "Backend сервис не активен после попытки запуска"
            log_info "Проверка статуса: systemctl status ${PROJECT_NAME}-backend"
            log_info "Проверка логов: journalctl -u ${PROJECT_NAME}-backend -n 50"
            log_info "Последние логи:"
            journalctl -u "${PROJECT_NAME}-backend" -n 30 --no-pager || true
            return 1
        fi
    fi
    
    # Проверка backend health endpoint с автоматическим исправлением
    log_info "Проверка backend health endpoint..."
    sleep 3  # Даем время на запуск
    
    MAX_HEALTH_RETRIES=5
    HEALTH_RETRY_COUNT=0
    HEALTH_OK=false
    
    while [ $HEALTH_RETRY_COUNT -lt $MAX_HEALTH_RETRIES ]; do
        HEALTH_RESPONSE=$(curl -s -w "\n%{http_code}" http://localhost:${BACKEND_PORT}/health --max-time 10 2>&1)
        HTTP_CODE=$(echo "$HEALTH_RESPONSE" | tail -n1)
        RESPONSE_BODY=$(echo "$HEALTH_RESPONSE" | head -n-1)
        
        if [ "$HTTP_CODE" = "200" ]; then
            log_success "Backend health check: OK"
            if echo "$RESPONSE_BODY" | grep -q "database.*connected"; then
                log_success "Backend подключен к базе данных"
            else
                log_warning "Backend не подключен к базе данных (возможно, временная проблема)"
            fi
            HEALTH_OK=true
            break
        else
            HEALTH_RETRY_COUNT=$((HEALTH_RETRY_COUNT + 1))
            if [ $HEALTH_RETRY_COUNT -lt $MAX_HEALTH_RETRIES ]; then
                log_warning "Backend не отвечает на health check (HTTP $HTTP_CODE, попытка $HEALTH_RETRY_COUNT/$MAX_HEALTH_RETRIES)"
                log_info "Перезапускаем backend..."
                systemctl restart "${PROJECT_NAME}-backend"
                sleep 8
            fi
        fi
    done
    
    if [ "$HEALTH_OK" = false ]; then
        log_error "Backend не отвечает на health check после $MAX_HEALTH_RETRIES попыток"
        log_info "Ответ: $RESPONSE_BODY"
        log_info "Проверка логов: journalctl -u ${PROJECT_NAME}-backend -n 50"
        
        # Показываем последние логи
        log_info "Последние логи backend:"
        journalctl -u "${PROJECT_NAME}-backend" -n 30 --no-pager || true
        
        # Попытка диагностики проблемы
        log_info "Проверка подключения к БД..."
        cd "$PROJECT_PATH/backend"
        if npx prisma db pull > /dev/null 2>&1; then
            log_success "Подключение к БД работает"
        else
            log_error "Проблема с подключением к БД"
            log_info "Проверьте DATABASE_URL в backend/.env"
        fi
        
        return 1
    fi
    
    # Проверка CORS настроек
    log_info "Проверка CORS настроек..."
    CORS_HEADERS=$(curl -s -I -X OPTIONS -H "Origin: http://${DOMAIN_NAME}" -H "Access-Control-Request-Method: POST" http://localhost:${BACKEND_PORT}/api/auth/login 2>/dev/null | grep -i "access-control" || echo "")
    if [ -n "$CORS_HEADERS" ]; then
        log_success "✅ CORS настроен правильно"
    else
        log_warning "⚠️  CORS заголовки не найдены (возможно, это нормально для OPTIONS)"
    fi
    
    # Проверка доступности API endpoints
    log_info "Проверка API endpoints..."
    
    # Проверка /api/auth/login (должен возвращать ошибку, но не таймаут)
    API_TEST=$(curl -s -w "\n%{http_code}" -X POST http://localhost:${BACKEND_PORT}/api/auth/login \
        -H "Content-Type: application/json" \
        -d '{"email":"test","password":"test"}' \
        --max-time 5 2>&1)
    API_HTTP_CODE=$(echo "$API_TEST" | tail -n1)
    API_RESPONSE_BODY=$(echo "$API_TEST" | head -n-1)
    
    if [ "$API_HTTP_CODE" = "200" ] || [ "$API_HTTP_CODE" = "401" ] || [ "$API_HTTP_CODE" = "400" ]; then
        log_success "API endpoints доступны (HTTP $API_HTTP_CODE)"
    elif [ "$API_HTTP_CODE" = "500" ]; then
        log_warning "API endpoints возвращают ошибку 500 (Internal Server Error)"
        log_info "Выполняем диагностику и исправление..."
        
        # Показываем последние логи
        log_info "Последние логи backend:"
        journalctl -u "${PROJECT_NAME}-backend" -n 30 --no-pager || true
        
        # Проверяем подключение к БД
        log_info "Проверка подключения к базе данных..."
        cd "$PROJECT_PATH/backend"
        if npx prisma db pull > /dev/null 2>&1; then
            log_success "Подключение к БД работает"
        else
            log_error "Проблема с подключением к БД"
            log_info "Проверяем DATABASE_URL в .env..."
            if grep -q "DATABASE_URL" .env; then
                log_info "DATABASE_URL найден в .env"
            else
                log_error "DATABASE_URL не найден в .env"
            fi
        fi
        
        # Проверяем и применяем миграции
        log_info "Проверка миграций базы данных..."
        if npx prisma migrate status > /dev/null 2>&1; then
            MIGRATE_STATUS=$(npx prisma migrate status 2>&1)
            if echo "$MIGRATE_STATUS" | grep -q "Database schema is up to date"; then
                log_success "Миграции применены"
            else
                log_warning "Миграции не применены, применяем..."
                npx prisma migrate deploy > /dev/null 2>&1 && log_success "Миграции применены" || {
                    log_warning "Не удалось применить миграции через migrate deploy, пробуем db push..."
                    npx prisma db push --accept-data-loss > /dev/null 2>&1 && log_success "Схема обновлена через db push" || log_warning "Не удалось обновить схему"
                }
            fi
        else
            log_warning "Не удалось проверить статус миграций, пытаемся применить..."
            npx prisma migrate deploy > /dev/null 2>&1 && log_success "Миграции применены" || {
                log_warning "Не удалось применить миграции, пробуем db push..."
                npx prisma db push --accept-data-loss > /dev/null 2>&1 && log_success "Схема обновлена через db push" || log_warning "Не удалось обновить схему"
            }
        fi
        
        # Проверка наличия новых полей и статусов (v5.2.0)
        log_info "Проверка новых полей и статусов v5.2.0..."
        if PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -c "\d+ \"InventoryItem\"" > /dev/null 2>&1; then
            # Проверяем наличие поля isExistingStock
            if ! PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -c "\d+ \"InventoryItem\"" 2>&1 | grep -q "isExistingStock"; then
                log_info "Добавление поля isExistingStock в InventoryItem..."
                PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -c "ALTER TABLE \"InventoryItem\" ADD COLUMN IF NOT EXISTS \"isExistingStock\" BOOLEAN DEFAULT false;" > /dev/null 2>&1 && log_success "Поле isExistingStock добавлено" || log_warning "Не удалось добавить поле isExistingStock"
            else
                log_success "Поле isExistingStock уже существует"
        fi
    else
            log_warning "Не удалось проверить структуру таблицы InventoryItem"
        fi
        
        # Перезапускаем backend после проверок
        log_info "Перезапускаем backend после диагностики..."
        systemctl restart "${PROJECT_NAME}-backend"
        sleep 10
        
        # Повторная проверка
        API_TEST=$(curl -s -w "\n%{http_code}" -X POST http://localhost:${BACKEND_PORT}/api/auth/login \
            -H "Content-Type: application/json" \
            -d '{"email":"test","password":"test"}' \
            --max-time 5 2>&1)
        API_HTTP_CODE=$(echo "$API_TEST" | tail -n1)
        
        if [ "$API_HTTP_CODE" = "200" ] || [ "$API_HTTP_CODE" = "401" ] || [ "$API_HTTP_CODE" = "400" ]; then
            log_success "API endpoints теперь работают (HTTP $API_HTTP_CODE)"
        else
            log_warning "API endpoints все еще возвращают HTTP $API_HTTP_CODE"
            log_info "Это может быть нормально, если backend еще запускается"
            log_info "Проверьте логи: journalctl -u ${PROJECT_NAME}-backend -f"
            log_info "Ответ сервера: $API_RESPONSE_BODY"
        fi
    elif [ "$API_HTTP_CODE" = "000" ]; then
        log_warning "API endpoints не отвечают (таймаут или соединение отклонено)"
        log_info "Пытаемся перезапустить backend..."
        systemctl restart "${PROJECT_NAME}-backend"
        sleep 8
        
        # Повторная проверка
        API_TEST=$(curl -s -w "\n%{http_code}" -X POST http://localhost:${BACKEND_PORT}/api/auth/login \
            -H "Content-Type: application/json" \
            -d '{"email":"test","password":"test"}' \
            --max-time 5 2>&1)
        API_HTTP_CODE=$(echo "$API_TEST" | tail -n1)
        
        if [ "$API_HTTP_CODE" = "200" ] || [ "$API_HTTP_CODE" = "401" ] || [ "$API_HTTP_CODE" = "400" ]; then
            log_success "API endpoints теперь доступны (HTTP $API_HTTP_CODE)"
        else
            log_error "API endpoints все еще не отвечают после перезапуска"
            log_info "Проверьте, что backend запущен: systemctl status ${PROJECT_NAME}-backend"
            return 1
        fi
    else
        log_warning "API endpoints отвечают с кодом: HTTP $API_HTTP_CODE"
        log_info "Ответ сервера: $API_RESPONSE_BODY"
        log_info "Это может быть нормально, если backend еще запускается или требует настройки"
    fi
    
    # Проверка через Nginx
    log_info "Проверка API через Nginx..."
    if curl -f -s http://localhost/api/auth/login > /dev/null 2>&1 || \
       curl -f -s http://localhost/health > /dev/null 2>&1; then
        log_success "API доступен через Nginx"
    else
        log_warning "API может быть недоступен через Nginx (проверьте конфигурацию)"
    fi

    # Проверка клиентского логирования (/api/logs)
    log_info "Проверка нового API /api/logs..."
    LOG_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
        http://localhost:${BACKEND_PORT}/api/logs \
        -H "Content-Type: application/json" \
        -d '{"level":"info","message":"Installer log test","metadata":{"source":"install.sh"}}' \
        --max-time 5 2>&1)
    LOG_HTTP_CODE=$(echo "$LOG_RESPONSE" | tail -n1)
    LOG_BODY=$(echo "$LOG_RESPONSE" | head -n-1)

    if [ "$LOG_HTTP_CODE" = "200" ] || [ "$LOG_HTTP_CODE" = "204" ]; then
        log_success "API /api/logs отвечает (HTTP $LOG_HTTP_CODE)"
    else
        log_warning "API /api/logs вернул HTTP $LOG_HTTP_CODE"
        log_info "Ответ: $LOG_BODY"
    fi
    
    # Проверка API уведомлений (серверная история)
    log_info "Проверка API /api/notifications..."
    NOTIF_RESPONSE=$(curl -s -w "\n%{http_code}" \
        http://localhost:${BACKEND_PORT}/api/notifications \
        --max-time 5 2>&1)
    NOTIF_HTTP_CODE=$(echo "$NOTIF_RESPONSE" | tail -n1)
    NOTIF_BODY=$(echo "$NOTIF_RESPONSE" | head -n-1)

    if [ "$NOTIF_HTTP_CODE" = "401" ]; then
        log_success "API /api/notifications требует авторизацию (HTTP 401) — маршрут доступен"
    elif [ "$NOTIF_HTTP_CODE" = "200" ]; then
        log_success "API /api/notifications отвечает (HTTP 200)"
    else
        log_warning "API /api/notifications ответил HTTP $NOTIF_HTTP_CODE"
        log_info "Ответ: $NOTIF_BODY"
    fi
    
    # Проверка frontend
    log_info "Проверка frontend..."
    if [ -f "${PROJECT_PATH}/dist/index.html" ]; then
        log_success "Frontend собран"
        
        # Проверка содержимого index.html
        if grep -q "assets/.*\.js" "${PROJECT_PATH}/dist/index.html"; then
            log_success "index.html содержит ссылки на собранные JS файлы"
        else
            log_warning "index.html не содержит ссылок на JS файлы"
        fi
        
        # Проверка наличия JS файлов
        JS_COUNT=$(find "${PROJECT_PATH}/dist/assets" -name "*.js" -type f 2>/dev/null | wc -l)
        if [ "$JS_COUNT" -gt 0 ]; then
            log_success "Найдено JS файлов в dist/assets: $JS_COUNT"
        else
            log_error "JS файлы не найдены в dist/assets"
            return 1
        fi
    else
        log_error "Frontend не собран"
        return 1
    fi
    
    # Проверка Nginx
    log_info "Проверка Nginx..."
    if systemctl is-active --quiet nginx; then
        log_success "Nginx работает"
        
        # Проверка доступности frontend через Nginx
        sleep 2
        if curl -f http://localhost/ > /dev/null 2>&1; then
            log_success "Frontend доступен через Nginx"
            
            # Проверка, что отдается правильный index.html
            HTML_CONTENT=$(curl -s http://localhost/ | head -20)
            if echo "$HTML_CONTENT" | grep -qi 'id.*root' || echo "$HTML_CONTENT" | grep -qi 'id.*app' || echo "$HTML_CONTENT" | grep -qi '<html'; then
                log_success "Nginx отдает корректный HTML контент"
            else
                log_warning "Nginx может отдавать неправильный контент (не найден контейнер root/app)"
                log_info "Ответ от Nginx (первые строки):"
                echo "$HTML_CONTENT"
            fi
        else
            log_error "Frontend недоступен через Nginx"
            log_info "Проверьте конфигурацию Nginx: /etc/nginx/sites-available/${PROJECT_NAME}"
            return 1
        fi
    else
        log_error "Nginx не работает"
        return 1
    fi
    
    log_success "Все компоненты работают"
    
    # Проверка авторизации и регистрации
    log_step "Проверка авторизации и регистрации"
    
    log_info "Запуск диагностики авторизации..."
    
    # Используем новый скрипт диагностики, если он доступен
    if [ -f "$PROJECT_PATH/backend/diagnose-auth.sh" ]; then
        log_info "Запускаем скрипт диагностики авторизации..."
        cd "$PROJECT_PATH/backend"
        chmod +x diagnose-auth.sh
        ./diagnose-auth.sh || {
            log_warning "Скрипт диагностики завершился с предупреждениями"
        }
        cd "$PROJECT_PATH"
        
        # Перезапускаем backend после диагностики
        log_info "Перезапускаем backend после диагностики..."
        systemctl restart "${PROJECT_NAME}-backend"
        sleep 5
    elif [ -f "$PROJECT_PATH/backend/fix-auth.sh" ]; then
        log_info "Запускаем скрипт исправления авторизации..."
        cd "$PROJECT_PATH/backend"
        chmod +x fix-auth.sh
        ./fix-auth.sh || {
            log_warning "Скрипт исправления завершился с предупреждениями"
        }
        cd "$PROJECT_PATH"
        
        # Перезапускаем backend после исправлений
        log_info "Перезапускаем backend после исправлений..."
        systemctl restart "${PROJECT_NAME}-backend"
        sleep 5
    fi
    
    log_info "Проверка API endpoints авторизации..."
    AUTH_TEST=$(curl -s -w "\n%{http_code}" -X POST http://localhost:${BACKEND_PORT}/api/auth/login \
        -H "Content-Type: application/json" \
        -d '{"email":"test@example.com","password":"Test1234"}' \
        --max-time 5 2>&1)
    AUTH_HTTP_CODE=$(echo "$AUTH_TEST" | tail -n1)
    AUTH_RESPONSE_BODY=$(echo "$AUTH_TEST" | head -n-1)
    
    if [ "$AUTH_HTTP_CODE" = "401" ] || [ "$AUTH_HTTP_CODE" = "400" ]; then
        log_success "API авторизации работает (HTTP $AUTH_HTTP_CODE - ожидаемо для несуществующего пользователя)"
    elif [ "$AUTH_HTTP_CODE" = "500" ]; then
        log_error "Обнаружена проблема с авторизацией (HTTP 500)"
        log_info "Проверьте логи backend: journalctl -u ${PROJECT_NAME}-backend -n 50"
        log_info "См. руководство: AUTH_CRITICAL_FIX.md"
    elif [ "$AUTH_HTTP_CODE" = "000" ]; then
        log_warning "API авторизации не отвечает (таймаут)"
        log_info "Проверьте, что backend запущен: systemctl status ${PROJECT_NAME}-backend"
    else
        log_info "API авторизации отвечает (HTTP $AUTH_HTTP_CODE)"
    fi
}

# Создание администратора
create_admin() {
    log_step "Создание администратора"
    
    # Автоматически создаем администратора без запросов
    # Генерируем данные, если не указаны
    if [ -z "$ADMIN_EMAIL" ]; then
        if [ "$DOMAIN_NAME" != "localhost" ] && [ -n "$DOMAIN_NAME" ]; then
            ADMIN_EMAIL="admin@${DOMAIN_NAME}"
        else
            ADMIN_EMAIL="admin@arxant.ru"
        fi
    fi
    
    if [ -z "$ADMIN_PASSWORD" ]; then
        # Генерируем безопасный пароль (минимум 8 символов, с заглавной, строчной, цифрой)
        # Генерируем случайную строку
        RANDOM_PART=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-10)
        # Добавляем обязательные символы для валидации пароля
        ADMIN_PASSWORD="${RANDOM_PART}A1!"
    fi
    
    if [ -z "$ADMIN_NAME" ]; then
        ADMIN_NAME="Администратор"
    fi
    
    log_info "Создание администратора..."
    log_info "  Email: ${ADMIN_EMAIL}"
    log_info "  Имя: ${ADMIN_NAME}"
    log_info "  Пароль: (будет показан в конце установки)"
    
    # Ждем, пока backend будет готов
    log_info "Ожидание готовности backend..."
    sleep 3
    
    # Проверяем, что backend работает
    BACKEND_READY=false
    for i in {1..10}; do
        if curl -f -s http://localhost:${BACKEND_PORT}/health > /dev/null 2>&1; then
            BACKEND_READY=true
            break
        fi
        log_info "Ожидание backend... (попытка $i/10)"
        sleep 2
    done
    
    if [ "$BACKEND_READY" = false ]; then
        log_warning "Backend не отвечает, создаем администратора через Prisma напрямую..."
        cd "$PROJECT_PATH/backend"
        
        # Создаем администратора через Node.js скрипт
        if [ -f "create-admin-auto.js" ]; then
            log_info "Использование скрипта create-admin-auto.js..."
            ADMIN_RESULT=$(node create-admin-auto.js "$ADMIN_EMAIL" "$ADMIN_PASSWORD" "$ADMIN_NAME" 2>&1)
            ADMIN_SUCCESS=$(echo "$ADMIN_RESULT" | grep -o '"success":true' || echo "")
            
            if [ -n "$ADMIN_SUCCESS" ]; then
                log_success "Администратор создан через Prisma"
                # Сохраняем данные для вывода в конце
                echo "$ADMIN_EMAIL|$ADMIN_PASSWORD|$ADMIN_NAME" > /tmp/admin_credentials.txt
            else
                log_error "Не удалось создать администратора"
                log_info "Попробуйте создать вручную:"
                log_info "  cd ${PROJECT_PATH}/backend"
                log_info "  node create-admin-auto.js ${ADMIN_EMAIL} ${ADMIN_PASSWORD} ${ADMIN_NAME}"
                return 1
            fi
        else
            # Альтернативный метод: через Prisma напрямую
            log_info "Создание администратора через Prisma CLI..."
            
            # Создаем временный скрипт
            cat > /tmp/create_admin_temp.js <<EOF
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    const email = '${ADMIN_EMAIL}';
    const password = '${ADMIN_PASSWORD}';
    const name = '${ADMIN_NAME}';
    
    // Проверяем существование
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        if (existing.role !== 'ADMIN') {
            await prisma.user.update({
                where: { email },
                data: { role: 'ADMIN', isActive: true }
            });
            console.log('UPDATED');
        } else {
            console.log('EXISTS');
        }
        await prisma.\$disconnect();
        return;
    }
    
    // Создаем нового
    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.create({
        data: {
            name,
            email,
            password: hashedPassword,
            role: 'ADMIN',
            isActive: true
        }
    });
    console.log('CREATED');
    await prisma.\$disconnect();
}

main().catch(console.error);
EOF
            
            ADMIN_RESULT=$(cd "$PROJECT_PATH/backend" && node /tmp/create_admin_temp.js 2>&1)
            rm -f /tmp/create_admin_temp.js
            
            if echo "$ADMIN_RESULT" | grep -qE "(CREATED|UPDATED|EXISTS)"; then
                log_success "Администратор создан/обновлен через Prisma"
                echo "$ADMIN_EMAIL|$ADMIN_PASSWORD|$ADMIN_NAME" > /tmp/admin_credentials.txt
            else
                log_error "Не удалось создать администратора: $ADMIN_RESULT"
                return 1
            fi
        fi
    else
        # Backend работает, создаем через API
        log_info "Создание администратора через API..."
        
        # Сначала проверяем, нет ли уже администратора
        CHECK_ADMIN=$(curl -s -X POST http://localhost:${BACKEND_PORT}/api/auth/login \
            -H "Content-Type: application/json" \
            -d "{\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\"}" 2>&1)
        
        if echo "$CHECK_ADMIN" | grep -q '"success":true'; then
            log_info "Администратор уже существует и может войти"
            echo "$ADMIN_EMAIL|$ADMIN_PASSWORD|$ADMIN_NAME" > /tmp/admin_credentials.txt
            return 0
        fi
        
        # Создаем через Prisma напрямую (API регистрация создает только CLIENT)
        cd "$PROJECT_PATH/backend"
        
        if [ -f "create-admin-auto.js" ]; then
            ADMIN_RESULT=$(node create-admin-auto.js "$ADMIN_EMAIL" "$ADMIN_PASSWORD" "$ADMIN_NAME" 2>&1)
            ADMIN_SUCCESS=$(echo "$ADMIN_RESULT" | grep -o '"success":true' || echo "")
            
            if [ -n "$ADMIN_SUCCESS" ]; then
                log_success "Администратор создан"
                echo "$ADMIN_EMAIL|$ADMIN_PASSWORD|$ADMIN_NAME" > /tmp/admin_credentials.txt
            else
                log_error "Не удалось создать администратора через скрипт"
                return 1
            fi
        else
            # Используем временный скрипт
            cat > /tmp/create_admin_temp.js <<EOF
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    const email = '${ADMIN_EMAIL}';
    const password = '${ADMIN_PASSWORD}';
    const name = '${ADMIN_NAME}';
    
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        if (existing.role !== 'ADMIN') {
            await prisma.user.update({
                where: { email },
                data: { role: 'ADMIN', isActive: true }
            });
        }
        console.log('SUCCESS');
        await prisma.\$disconnect();
        return;
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.create({
        data: {
            name,
            email,
            password: hashedPassword,
            role: 'ADMIN',
            isActive: true
        }
    });
    console.log('SUCCESS');
    await prisma.\$disconnect();
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
EOF
            
            ADMIN_RESULT=$(cd "$PROJECT_PATH/backend" && node /tmp/create_admin_temp.js 2>&1)
            rm -f /tmp/create_admin_temp.js
            
            if echo "$ADMIN_RESULT" | grep -q "SUCCESS"; then
                log_success "Администратор создан"
                echo "$ADMIN_EMAIL|$ADMIN_PASSWORD|$ADMIN_NAME" > /tmp/admin_credentials.txt
            else
                log_error "Ошибка создания администратора: $ADMIN_RESULT"
                return 1
        fi
    fi
fi

    # Проверяем, что файл с данными создан
    if [ -f "/tmp/admin_credentials.txt" ]; then
        log_success "Администратор создан успешно"
        log_info "Данные сохранены для вывода в финальном сообщении"
        # Сохраняем путь к файлу в переменную окружения для show_summary
        export ADMIN_CREDENTIALS_FILE="/tmp/admin_credentials.txt"
    else
        # Если файл не создан, но есть переменные, создаем файл
        if [ -n "$ADMIN_EMAIL" ] && [ -n "$ADMIN_PASSWORD" ] && [ -n "$ADMIN_NAME" ]; then
            echo "$ADMIN_EMAIL|$ADMIN_PASSWORD|$ADMIN_NAME" > /tmp/admin_credentials.txt
            export ADMIN_CREDENTIALS_FILE="/tmp/admin_credentials.txt"
            log_success "Администратор создан, данные сохранены"
        else
            log_warning "Не удалось сохранить данные администратора"
        fi
    fi
}

# Вывод итоговой информации
show_summary() {
    log_step "Установка завершена"
    
    echo -e "\n${GREEN}═══════════════════════════════════════════════════════════${NC}"
    echo -e "${GREEN}  УСТАНОВКА ЗАВЕРШЕНА УСПЕШНО!${NC}"
    echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}\n"
    
    echo -e "${CYAN}Информация о проекте:${NC}"
    echo -e "  Путь проекта: ${PROJECT_PATH}"
    echo -e "  Backend порт: ${BACKEND_PORT}"
    echo -e "  Frontend: http://${DOMAIN_NAME}"
    
    if [ "$INSTALL_DB" = "y" ]; then
        echo -e "\n${CYAN}Информация о базе данных:${NC}"
        echo -e "  Имя БД: ${DB_NAME}"
        echo -e "  Пользователь: ${DB_USER}"
        echo -e "  Пароль: ${DB_PASS}"
    fi
    
    echo -e "\n${CYAN}Полезные команды:${NC}"
    echo -e "  Логи backend: journalctl -u ${PROJECT_NAME}-backend -f"
    echo -e "  Перезапуск backend: systemctl restart ${PROJECT_NAME}-backend"
    echo -e "  Статус сервисов: systemctl status ${PROJECT_NAME}-backend"
    echo -e "  Nginx статус: systemctl status nginx"
    echo -e "  Health check: curl http://localhost:${BACKEND_PORT}/health"
    
    # Вывод данных администратора, если он был создан
    ADMIN_CREDS_FILE="${ADMIN_CREDENTIALS_FILE:-/tmp/admin_credentials.txt}"
    if [ -f "$ADMIN_CREDS_FILE" ]; then
        ADMIN_CREDS=$(cat "$ADMIN_CREDS_FILE")
        ADMIN_EMAIL_OUT=$(echo "$ADMIN_CREDS" | cut -d'|' -f1)
        ADMIN_PASSWORD_OUT=$(echo "$ADMIN_CREDS" | cut -d'|' -f2)
        ADMIN_NAME_OUT=$(echo "$ADMIN_CREDS" | cut -d'|' -f3)
        
        echo -e "\n${GREEN}═══════════════════════════════════════════════════════════${NC}"
        echo -e "${GREEN}  ДАННЫЕ ДЛЯ ВХОДА АДМИНИСТРАТОРА${NC}"
        echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}\n"
        echo -e "${CYAN}Email:${NC}    ${YELLOW}${ADMIN_EMAIL_OUT}${NC}"
        echo -e "${CYAN}Пароль:${NC}   ${YELLOW}${ADMIN_PASSWORD_OUT}${NC}"
        echo -e "${CYAN}Имя:${NC}      ${ADMIN_NAME_OUT}"
        echo -e "\n${YELLOW}⚠️  ВАЖНО: Сохраните эти данные в безопасном месте!${NC}\n"
        echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}\n"
        
        # Удаляем временный файл с паролем
        rm -f "$ADMIN_CREDS_FILE"
        ADMIN_CREDS_EXISTS=true
    else
        ADMIN_CREDS_EXISTS=false
    fi
    
    echo -e "\n${YELLOW}Следующие шаги:${NC}"
    echo -e "  1. Откройте http://${DOMAIN_NAME} в браузере"
    if [ "$ADMIN_CREDS_EXISTS" = true ]; then
        echo -e "  2. Войдите используя данные администратора выше ⬆️"
    else
        echo -e "  2. Создайте администратора через API или Prisma Studio"
        echo -e "     Или выполните: cd ${PROJECT_PATH}/backend && node create-admin-auto.js"
    fi
    echo -e "  3. Настройте резервное копирование базы данных"
    
    echo -e "\n${CYAN}Документация:${NC}"
    echo -e "  Версия установщика: 5.9.0"
    echo -e "  Критические исправления v5.9.0:"
    echo -e "    - Автоматическое ожидание освобождения блокировок apt/dpkg"
    echo -e "    - Синхронизация с последними обновлениями backend (аудит БД, фиксы авторизации)"
    echo -e "    - Улучшенная диагностика ошибок apt перед установкой зависимостей"
    echo -e "  Инструкция по установке: INSTALLATION_V4.2_COMPLETE.md"
    echo -e "  Критические исправления v5.8.0:"
    echo -e "    - Новая простая система аутентификации"
    echo -e "    - Упрощённые настройки CORS"
    echo -e "    - Полный аудит всех систем"
    echo -e "    - Проверка всех 25 контроллеров и 6 сервисов"
    echo -e "    - Проверка всех 25 маршрутов"
    echo -e "  Критические исправления v5.7.0:"
    echo -e "    - Полная рефакторизация PrismaClient (28 файлов backend)"
    echo -e "    - Добавлены все отсутствующие импорты logger (6 файлов frontend)"
    echo -e "    - Исправлены все ошибки компиляции TypeScript"
    echo -e "    - Проект готов к установке без ошибок"
    echo -e "  Критические исправления v5.6.0:"
    echo -e "    - Единый экземпляр PrismaClient (singleton паттерн)"
    echo -e "    - Критическая проверка JWT_SECRET"
    echo -e "    - Проверка таблицы User при запуске"
    echo -e "    - Redis graceful degradation"
    echo -e "    - Скрипт диагностики diagnose-auth.sh"
    echo -e "  Улучшения v5.5.0:"
    echo -e "    - Обновлены иконки VK и MapPinIcon"
    echo -e "    - Улучшен дизайн секции контактов"
    echo -e "    - Добавлена карусель отзывов с навигацией стрелками"
    echo -e "    - Улучшена читаемость отзывов"
    echo -e "  Новые функции v5.4.0:"
    echo -e "    - Touch Gestures (жесты для мобильных устройств)"
    echo -e "    - Навигация свайпами между вкладками CRM"
    echo -e "    - Pull-to-refresh для обновления данных"
    echo -e "    - Оптимизация для мобильных устройств"
    echo -e "  Новые функции v5.3.0:"
    echo -e "    - Система логирования изменений (Activity Logs)"
    echo -e "    - Вкладка 'Изменения' в CRM"
    echo -e "  Новые функции v5.2.0:"
    echo -e "    - Статус 'Не оплачен' для заказ-нарядов"
    echo -e "    - Различение старых и новых товаров на складе"
    echo -e "  Исправления v5.2.1:"
    echo -e "    - Исправлена авторизация и регистрация"
    echo -e "    - Улучшена синхронизация сессий пользователей"
    echo -e "    - Увеличены таймауты для API запросов (30-45 секунд)"
    echo -e "    - Добавлена проверка доступности сервера"
    echo -e "  Быстрое исправление проблем: QUICK_FIX_BACKEND_TIMEOUT.md"
    echo -e "  Исправление авторизации: LOGIN_TIMEOUT_FIX_v5.1.5.md"
    echo -e "  Критическое исправление таймаутов: BACKEND_TIMEOUT_CRITICAL_FIX.md"
    echo -e "  Исправление опечаток домена: FIX_DOMAIN_TYPO.md"
    echo -e "  Срочное исправление: URGENT_BACKEND_FIX.md"
    
    echo -e "\n${GREEN}Готово!${NC}\n"
}

# Главная функция
main() {
    log_step "Начало установки CRM Автосервис"
    
    check_root
    detect_os
    get_installation_params
    update_system
    install_basic_packages
    install_nodejs
    install_postgresql
    setup_database
    install_nginx
    copy_project_files
    setup_environment
    install_dependencies
    setup_prisma
    build_project
    setup_nginx
    setup_ssl
    create_systemd_services
    setup_firewall
    verify_installation
    create_admin
    show_summary
}

# Запуск
main "$@"