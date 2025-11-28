#!/bin/bash

###############################################################################
# Скрипт миграции данных из localStorage в базу данных PostgreSQL
# Использование: ./migrate-to-api.sh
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

# Проверка Node.js
if ! command -v node &> /dev/null; then
    log_error "Node.js не установлен"
    exit 1
fi

# Определение пути к проекту
PROJECT_PATH=${1:-/var/www/arxant-crm}

if [ ! -d "$PROJECT_PATH" ]; then
    log_error "Директория проекта не найдена: $PROJECT_PATH"
    exit 1
fi

cd "$PROJECT_PATH"

# Проверка backend
if [ ! -d "backend" ]; then
    log_error "Директория backend не найдена"
    exit 1
fi

cd backend

# Проверка .env
if [ ! -f ".env" ]; then
    log_error ".env файл не найден в backend/"
    exit 1
fi

log_info "Начинаем миграцию данных из localStorage в PostgreSQL..."

# Создаем скрипт миграции
cat > migrate-data.js <<'MIGRATE_SCRIPT'
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

// Функция для чтения данных из localStorage (симуляция)
// В реальности нужно экспортировать данные из браузера
function readLocalStorageData() {
    const dataPath = process.env.LOCALSTORAGE_DATA_PATH || './localStorage-export.json';
    
    if (!fs.existsSync(dataPath)) {
        console.log('Файл с данными localStorage не найден. Создайте его вручную.');
        console.log('См. инструкцию в MIGRATION_GUIDE.md');
        return null;
    }
    
    return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

async function migrateUsers(users) {
    console.log(`Миграция ${users.length} пользователей...`);
    
    for (const user of users) {
        try {
            await prisma.user.upsert({
                where: { email: user.email },
                update: {
                    name: user.name,
                    role: user.role.toUpperCase(),
                    position: user.position,
                    phone: user.phone,
                    address: user.address,
                    discountCard: user.discountCard ? parseFloat(user.discountCard) : null,
                    isActive: user.isActive !== false
                },
                create: {
                    name: user.name,
                    email: user.email,
                    password: user.password || 'changeme', // ВАЖНО: измените пароли!
                    role: user.role.toUpperCase(),
                    position: user.position,
                    phone: user.phone,
                    address: user.address,
                    discountCard: user.discountCard ? parseFloat(user.discountCard) : null,
                    isActive: user.isActive !== false
                }
            });
        } catch (error) {
            console.error(`Ошибка при миграции пользователя ${user.email}:`, error.message);
        }
    }
    
    console.log('✓ Пользователи мигрированы');
}

async function migrateVehicles(vehicles, users) {
    console.log(`Миграция ${vehicles.length} транспортных средств...`);
    
    // Создаем маппинг старых id пользователей на новые
    const userMap = new Map();
    const dbUsers = await prisma.user.findMany();
    for (const dbUser of dbUsers) {
        const oldUser = users.find(u => u.email === dbUser.email);
        if (oldUser) {
            userMap.set(oldUser.id, dbUser.id);
        }
    }
    
    for (const vehicle of vehicles) {
        try {
            const ownerId = userMap.get(vehicle.ownerId);
            if (!ownerId) {
                console.warn(`Пропуск ТС ${vehicle.brand} ${vehicle.model}: владелец не найден`);
                continue;
            }
            
            await prisma.vehicle.upsert({
                where: { vin: vehicle.vin || `temp-${vehicle.id}` },
                update: {
                    brand: vehicle.brand,
                    model: vehicle.model,
                    year: vehicle.year,
                    plate: vehicle.plate,
                    mileage: vehicle.mileage,
                    engineNo: vehicle.engineNo,
                    bodyNo: vehicle.bodyNo,
                    color: vehicle.color,
                    vehicleType: vehicle.vehicleType
                },
                create: {
                    ownerId: ownerId,
                    brand: vehicle.brand,
                    model: vehicle.model,
                    year: vehicle.year,
                    vin: vehicle.vin || `temp-${vehicle.id}`,
                    plate: vehicle.plate,
                    mileage: vehicle.mileage,
                    engineNo: vehicle.engineNo,
                    bodyNo: vehicle.bodyNo,
                    color: vehicle.color,
                    vehicleType: vehicle.vehicleType
                }
            });
        } catch (error) {
            console.error(`Ошибка при миграции ТС ${vehicle.brand} ${vehicle.model}:`, error.message);
        }
    }
    
    console.log('✓ Транспортные средства мигрированы');
}

async function migrateServices(services) {
    console.log(`Миграция ${services.length} услуг...`);
    
    for (const service of services) {
        try {
            await prisma.service.upsert({
                where: { id: service.id },
                update: {
                    name: service.name,
                    code: service.code,
                    category: service.category,
                    pricingType: service.pricingType || 'fixed',
                    price: service.price ? parseFloat(service.price) : null,
                    standardHours: service.standardHours ? parseFloat(service.standardHours) : null,
                    durationMinutes: service.durationMinutes,
                    isActive: service.isActive !== false
                },
                create: {
                    id: service.id,
                    name: service.name,
                    code: service.code,
                    category: service.category,
                    pricingType: service.pricingType || 'fixed',
                    price: service.price ? parseFloat(service.price) : null,
                    standardHours: service.standardHours ? parseFloat(service.standardHours) : null,
                    durationMinutes: service.durationMinutes,
                    isActive: service.isActive !== false
                }
            });
        } catch (error) {
            console.error(`Ошибка при миграции услуги ${service.name}:`, error.message);
        }
    }
    
    console.log('✓ Услуги мигрированы');
}

async function migrateInventory(inventory) {
    console.log(`Миграция ${inventory.length} товаров на складе...`);
    
    for (const item of inventory) {
        try {
            await prisma.inventoryItem.upsert({
                where: { sku: item.sku || `SKU-${item.id}` },
                update: {
                    name: item.name,
                    quantity: item.quantity || 0,
                    sellingPrice: parseFloat(item.sellingPrice || item.price || 0),
                    costPrice: item.costPrice ? parseFloat(item.costPrice) : null,
                    markupType: item.markupType,
                    markupValue: item.markupValue ? parseFloat(item.markupValue) : null,
                    minQuantity: item.minQuantity || 0,
                    unit: item.unit || 'шт.',
                    minStockLevel: item.minStockLevel,
                    reorderQuantity: item.reorderQuantity,
                    autoReorderEnabled: item.autoReorderEnabled || false,
                    supplierId: item.supplierId
                },
                create: {
                    name: item.name,
                    sku: item.sku || `SKU-${item.id}`,
                    quantity: item.quantity || 0,
                    sellingPrice: parseFloat(item.sellingPrice || item.price || 0),
                    costPrice: item.costPrice ? parseFloat(item.costPrice) : null,
                    markupType: item.markupType,
                    markupValue: item.markupValue ? parseFloat(item.markupValue) : null,
                    minQuantity: item.minQuantity || 0,
                    unit: item.unit || 'шт.',
                    minStockLevel: item.minStockLevel,
                    reorderQuantity: item.reorderQuantity,
                    autoReorderEnabled: item.autoReorderEnabled || false,
                    supplierId: item.supplierId
                }
            });
        } catch (error) {
            console.error(`Ошибка при миграции товара ${item.name}:`, error.message);
        }
    }
    
    console.log('✓ Товары на складе мигрированы');
}

async function migrateWorkOrders(workOrders, users, vehicles) {
    console.log(`Миграция ${workOrders.length} заказ-нарядов...`);
    
    // Создаем маппинги
    const userMap = new Map();
    const vehicleMap = new Map();
    
    const dbUsers = await prisma.user.findMany();
    for (const dbUser of dbUsers) {
        const oldUser = users.find(u => u.email === dbUser.email);
        if (oldUser) {
            userMap.set(oldUser.id, dbUser.id);
        }
    }
    
    const dbVehicles = await prisma.vehicle.findMany();
    for (const dbVehicle of dbVehicles) {
        const oldVehicle = vehicles.find(v => 
            v.brand === dbVehicle.brand && 
            v.model === dbVehicle.model && 
            (v.vin === dbVehicle.vin || v.plate === dbVehicle.plate)
        );
        if (oldVehicle) {
            vehicleMap.set(oldVehicle.id, dbVehicle.id);
        }
    }
    
    for (const order of workOrders) {
        try {
            const clientId = userMap.get(order.clientId);
            const vehicleId = vehicleMap.get(order.vehicleId);
            
            if (!clientId || !vehicleId) {
                console.warn(`Пропуск заказ-наряда ${order.orderNumber}: клиент или ТС не найдены`);
                continue;
            }
            
            const employeeId = order.employeeId ? userMap.get(order.employeeId) : null;
            const managerId = order.managerId ? userMap.get(order.managerId) : null;
            
            await prisma.workOrder.upsert({
                where: { orderNumber: order.orderNumber },
                update: {
                    clientId: clientId,
                    clientName: order.clientName,
                    vehicleId: vehicleId,
                    employeeId: employeeId,
                    managerId: managerId,
                    description: order.description,
                    recommendations: order.recommendations,
                    status: order.status?.toUpperCase().replace(' ', '_') || 'NEW',
                    scheduledDate: order.scheduledDate ? new Date(order.scheduledDate) : null,
                    scheduledTime: order.scheduledTime,
                    completedAt: order.completedAt ? new Date(order.completedAt) : null,
                    totalPrice: parseFloat(order.totalPrice || 0),
                    serviceDiscount: parseFloat(order.serviceDiscount || 0),
                    partsDiscount: parseFloat(order.partsDiscount || 0)
                },
                create: {
                    orderNumber: order.orderNumber,
                    clientId: clientId,
                    clientName: order.clientName,
                    vehicleId: vehicleId,
                    employeeId: employeeId,
                    managerId: managerId,
                    description: order.description,
                    recommendations: order.recommendations,
                    status: order.status?.toUpperCase().replace(' ', '_') || 'NEW',
                    scheduledDate: order.scheduledDate ? new Date(order.scheduledDate) : null,
                    scheduledTime: order.scheduledTime,
                    completedAt: order.completedAt ? new Date(order.completedAt) : null,
                    totalPrice: parseFloat(order.totalPrice || 0),
                    serviceDiscount: parseFloat(order.serviceDiscount || 0),
                    partsDiscount: parseFloat(order.partsDiscount || 0),
                    services: {
                        create: (order.services || []).map((s: any) => ({
                            name: s.name,
                            code: s.code,
                            description: s.description,
                            quantity: parseFloat(s.quantity || 1),
                            coefficient: parseFloat(s.coefficient || 1),
                            price: parseFloat(s.price || 0),
                            pricingType: s.pricingType || 'fixed',
                            standardHours: s.standardHours ? parseFloat(s.standardHours) : null,
                            discount: parseFloat(s.discount || 0),
                            serviceId: s.serviceId
                        }))
                    },
                    parts: {
                        create: (order.parts || []).map((p: any) => ({
                            name: p.name,
                            quantity: parseFloat(p.quantity || 1),
                            sellingPrice: parseFloat(p.price || p.sellingPrice || 0),
                            costPrice: p.costPrice ? parseFloat(p.costPrice) : null,
                            discount: parseFloat(p.discount || 0),
                            unit: p.unit || 'шт.',
                            inventoryItemId: p.inventoryItemId
                        }))
                    }
                }
            });
        } catch (error) {
            console.error(`Ошибка при миграции заказ-наряда ${order.orderNumber}:`, error.message);
        }
    }
    
    console.log('✓ Заказ-наряды мигрированы');
}

async function main() {
    console.log('=== Миграция данных из localStorage в PostgreSQL ===\n');
    
    const data = readLocalStorageData();
    if (!data) {
        process.exit(1);
    }
    
    try {
        // Миграция в правильном порядке (с учетом зависимостей)
        if (data.users) await migrateUsers(data.users);
        if (data.services) await migrateServices(data.services);
        if (data.vehicles && data.users) await migrateVehicles(data.vehicles, data.users);
        if (data.inventory) await migrateInventory(data.inventory);
        if (data.workOrders && data.users && data.vehicles) {
            await migrateWorkOrders(data.workOrders, data.users, data.vehicles);
        }
        
        console.log('\n✓ Миграция завершена успешно!');
    } catch (error) {
        console.error('\n✗ Ошибка миграции:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

main();
MIGRATE_SCRIPT

log_success "Скрипт миграции создан: backend/migrate-data.js"
log_info "Следующие шаги см. в MIGRATION_GUIDE.md"

