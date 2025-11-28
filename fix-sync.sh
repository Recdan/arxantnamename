#!/bin/bash

###############################################################################
# Скрипт автоматического исправления синхронизации данных
# Заменяет useLocalStorage на useSyncedStorage в App.tsx
# Использование: ./fix-sync.sh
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

# Определение пути к проекту
PROJECT_PATH=${1:-/var/www/arxant-crm}

if [ ! -d "$PROJECT_PATH" ]; then
    log_error "Директория проекта не найдена: $PROJECT_PATH"
    exit 1
fi

cd "$PROJECT_PATH"

log_info "Исправление синхронизации данных в $PROJECT_PATH"

# Проверка наличия App.tsx
if [ ! -f "App.tsx" ]; then
    log_error "App.tsx не найден"
    exit 1
fi

# Создание резервной копии
log_info "Создание резервной копии App.tsx..."
cp App.tsx App.tsx.backup.$(date +%Y%m%d_%H%M%S)
log_success "Резервная копия создана"

# Проверка наличия useSyncedStorage
if ! grep -q "useSyncedStorage" "App.tsx"; then
    log_info "Добавление импорта useSyncedStorage..."
    
    # Добавляем импорт после других импортов
    sed -i '/import { DataSyncService }/a\
import { useSyncedStorage } from '\''./src/hooks/useSyncedStorage'\'';
' App.tsx
    
    log_success "Импорт добавлен"
fi

# Замена useLocalStorage на useSyncedStorage для основных сущностей
log_info "Замена useLocalStorage на useSyncedStorage..."

# WorkOrders
if grep -q "const \[workOrders, setWorkOrders\] = useLocalStorage<WorkOrder\[\]>" App.tsx; then
    sed -i 's/const \[workOrders, setWorkOrders\] = useLocalStorage<WorkOrder\[\]>('\''workOrders'\'', initialWorkOrders);/const [workOrders, setWorkOrders] = useSyncedStorage<WorkOrder>('\''workOrders'\'', initialWorkOrders, { syncType: '\''workOrder'\'' });/' App.tsx
    log_success "WorkOrders обновлены"
fi

# Users
if grep -q "const \[users, setUsers\] = useLocalStorage<User\[\]>" App.tsx | grep -v "const \[users, setUsers\] = useSyncedStorage"; then
    sed -i 's/const \[users, setUsers\] = useLocalStorage<User\[\]>('\''users'\'', initialUsers);/const [users, setUsers] = useSyncedStorage<User>('\''users'\'', initialUsers, { syncType: '\''user'\'' });/' App.tsx
    log_success "Users обновлены"
fi

# Vehicles
if grep -q "const \[vehicles, setVehicles\] = useLocalStorage<Vehicle\[\]>" App.tsx; then
    sed -i 's/const \[vehicles, setVehicles\] = useLocalStorage<Vehicle\[\]>('\''vehicles'\'', initialVehicles);/const [vehicles, setVehicles] = useSyncedStorage<Vehicle>('\''vehicles'\'', initialVehicles, { syncType: '\''vehicle'\'' });/' App.tsx
    log_success "Vehicles обновлены"
fi

# Inventory
if grep -q "const \[inventory, setInventory\] = useLocalStorage<InventoryItem\[\]>" App.tsx; then
    sed -i 's/const \[inventory, setInventory\] = useLocalStorage<InventoryItem\[\]>('\''inventory'\'', initialInventory);/const [inventory, setInventory] = useSyncedStorage<InventoryItem>('\''inventory'\'', initialInventory, { syncType: '\''inventory'\'' });/' App.tsx
    log_success "Inventory обновлены"
fi

# Services
if grep -q "const \[services, setServices\] = useLocalStorage<Service\[\]>" App.tsx; then
    sed -i 's/const \[services, setServices\] = useLocalStorage<Service\[\]>('\''services'\'', initialServices);/const [services, setServices] = useSyncedStorage<Service>('\''services'\'', initialServices, { syncType: '\''service'\'' });/' App.tsx
    log_success "Services обновлены"
fi

# Удаление старого useEffect для синхронизации (если есть)
if grep -q "// Синхронизация данных с сервером при загрузке" App.tsx; then
    log_info "Удаление старого кода синхронизации..."
    # Это сложнее сделать через sed, оставим как есть или сделаем вручную
    log_warning "Проверьте App.tsx вручную - удалите старый useEffect для синхронизации"
fi

# Пересборка проекта
log_info "Пересборка проекта..."
if npm run build; then
    log_success "Проект пересобран"
else
    log_error "Ошибка при сборке проекта"
    log_info "Восстанавливаем резервную копию..."
    cp App.tsx.backup.* App.tsx 2>/dev/null || true
    exit 1
fi

# Перезапуск backend (если установлен)
if [ -d "backend" ] && command -v pm2 &> /dev/null; then
    log_info "Перезапуск backend..."
    pm2 restart arxant-crm-backend 2>/dev/null || log_warning "Backend не запущен через PM2"
fi

# Перезагрузка Nginx
if command -v nginx &> /dev/null; then
    log_info "Перезагрузка Nginx..."
    systemctl reload nginx 2>/dev/null || sudo systemctl reload nginx 2>/dev/null || log_warning "Не удалось перезагрузить Nginx"
fi

log_success "Исправление завершено!"
log_info "Проверьте работу синхронизации в браузере"

