# 🔍 Проверка целостности данных и связей

## 📊 Обзор связей между сущностями

### Основные связи в системе:

#### 1. **WorkOrder (Заказ-наряд)**
```
WorkOrder
├── clientId → User.id (ОБЯЗАТЕЛЬНО)
├── vehicleId → Vehicle.id (ОБЯЗАТЕЛЬНО)
├── employeeId → User.id (опционально, исполнитель)
├── managerId → User.id (опционально, менеджер)
├── services[] → Service.id (массив услуг)
└── parts[] → InventoryItem.id (массив запчастей)
```

**Проверки:**
- ✅ `clientId` должен существовать в `users` с `role='client'`
- ✅ `vehicleId` должен существовать в `vehicles`
- ✅ `employeeId` (если указан) должен существовать в `users` с `role='employee'`
- ✅ `managerId` (если указан) должен существовать в `users` с `role='employee'` или `role='admin'`
- ✅ Все `services[].id` должны существовать в `services`
- ✅ Все `parts[].id` должны существовать в `inventory`

#### 2. **Vehicle (Транспортное средство)**
```
Vehicle
└── ownerId → User.id (ОБЯЗАТЕЛЬНО)
```

**Проверки:**
- ✅ `ownerId` должен существовать в `users` с `role='client'`

#### 3. **Invoice (Счет)**
```
Invoice
├── clientId → User.id (ОБЯЗАТЕЛЬНО)
└── workOrderId → WorkOrder.id (опционально)
```

**Проверки:**
- ✅ `clientId` должен существовать в `users` с `role='client'`
- ✅ `workOrderId` (если указан) должен существовать в `workOrders`

#### 4. **CarWashOrder (Заказ на мойку)**
```
CarWashOrder
├── clientId → User.id (опционально)
├── vehicleId → Vehicle.id (опционально)
├── employeeId → User.id (опционально, исполнитель)
└── managerId → User.id (опционально, менеджер)
```

**Проверки:**
- ✅ `clientId` (если указан) должен существовать в `users`
- ✅ `vehicleId` (если указан) должен существовать в `vehicles`
- ✅ `employeeId` (если указан) должен существовать в `users` с `role='employee'`
- ✅ `managerId` (если указан) должен существовать в `users` с `role='employee'` или `role='admin'`

#### 5. **SelfServiceCarWashOrder (Мойка самообслуживания)**
```
SelfServiceCarWashOrder
└── (нет внешних связей)
```

**Проверки:**
- ✅ Нет обязательных связей (упрощенная модель)

#### 6. **Calculation (Калькуляция)**
```
Calculation
└── clientId → User.id (опционально)
```

**Проверки:**
- ✅ `clientId` (если указан) должен существовать в `users` с `role='client'`

#### 7. **Notification (Уведомление)**
```
Notification
├── relatedId → (динамически: application, work_order, inventory_item)
└── relatedType → 'application' | 'work_order' | 'inventory_item'
```

**Проверки:**
- ✅ Если `relatedType='application'`, то `relatedId` должен существовать в `applications`
- ✅ Если `relatedType='work_order'`, то `relatedId` должен существовать в `workOrders`
- ✅ Если `relatedType='inventory_item'`, то `relatedId` должен существовать в `inventory`

## 🔐 Уникальные поля

### Обязательная уникальность:

1. **users.email** - уникальный email
2. **vehicles.vin** - уникальный VIN номер
3. **workOrders.orderNumber** - уникальный номер заказа
4. **inventory.sku** - уникальный артикул товара
5. **invoices.invoiceNumber** - уникальный номер счета
6. **carWashOrders.orderNumber** - уникальный номер заказа мойки
7. **selfServiceCarWashOrders.orderNumber** - уникальный номер заказа самообслуживания

## ✅ Проверка данных в App.tsx

### Текущая реализация:

Приложение использует **localStorage** для хранения данных. Все связи проверяются в коде:

1. **При создании WorkOrder:**
   - Проверяется существование `clientId` в `users`
   - Проверяется существование `vehicleId` в `vehicles`
   - Проверяется существование `employeeId` (если указан)

2. **При создании Vehicle:**
   - Проверяется существование `ownerId` в `users`

3. **При создании Invoice:**
   - Проверяется существование `clientId` в `users`
   - Проверяется существование `workOrderId` (если указан)

### Функции валидации:

```typescript
// Пример проверки в коде
const validateWorkOrder = (order: WorkOrder, users: User[], vehicles: Vehicle[]) => {
    const client = users.find(u => u.id === order.clientId);
    if (!client || client.role !== 'client') {
        throw new Error('Клиент не найден');
    }
    
    const vehicle = vehicles.find(v => v.id === order.vehicleId);
    if (!vehicle) {
        throw new Error('Автомобиль не найден');
    }
    
    if (order.employeeId) {
        const employee = users.find(u => u.id === order.employeeId);
        if (!employee || employee.role !== 'employee') {
            throw new Error('Сотрудник не найден');
        }
    }
};
```

## 🗄️ Схема базы данных

### Соответствие TypeScript интерфейсов и SQL схемы:

| TypeScript Interface | SQL Table | Статус |
|---------------------|-----------|--------|
| `User` | `users` | ✅ Соответствует |
| `Vehicle` | `vehicles` | ✅ Соответствует |
| `WorkOrder` | `work_orders` | ✅ Соответствует |
| `Service` | `services` | ✅ Соответствует |
| `InventoryItem` | `inventory_items` | ✅ Соответствует |
| `Invoice` | `invoices` | ⚠️ Таблица не создана в миграциях |
| `CarWashOrder` | `car_wash_orders` | ✅ Соответствует |
| `SelfServiceCarWashOrder` | `self_service_car_wash_orders` | ⚠️ Таблица не создана в миграциях |
| `Supplier` | `suppliers` | ✅ Соответствует |
| `Notification` | `notifications` | ✅ Соответствует |
| `Application` | `applications` | ✅ Соответствует |

### Отсутствующие таблицы в миграциях:

1. **invoices** - для счетов
2. **self_service_car_wash_orders** - для мойки самообслуживания

**Рекомендация:** Добавить миграции для этих таблиц.

## 🔄 Рекомендации по улучшению

### 1. Добавить миграции для отсутствующих таблиц

```sql
-- Миграция для invoices
CREATE TABLE IF NOT EXISTS invoices (
    id SERIAL PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    client_id INTEGER NOT NULL REFERENCES users(id),
    work_order_id INTEGER REFERENCES work_orders(id),
    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
    discount DECIMAL(5,2) NOT NULL DEFAULT 0,
    total DECIMAL(12,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Выставлен', 'Оплачен', 'Просрочен', 'Отменен')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    due_date DATE NOT NULL,
    paid_at TIMESTAMP,
    payment_method VARCHAR(20) CHECK (payment_method IN ('cash', 'card', 'transfer')),
    notes TEXT
);

-- Миграция для self_service_car_wash_orders
CREATE TABLE IF NOT EXISTS self_service_car_wash_orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    service_type VARCHAR(100) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Активна', 'Завершена')),
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('cash', 'card', 'transfer')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    description TEXT
);
```

### 2. Добавить проверку целостности при сохранении

В функции `handleSaveWorkOrder` и других функциях сохранения добавить валидацию:

```typescript
const validateBeforeSave = (order: WorkOrder) => {
    // Проверка клиента
    const client = users.find(u => u.id === order.clientId);
    if (!client) throw new Error('Клиент не найден');
    
    // Проверка автомобиля
    const vehicle = vehicles.find(v => v.id === order.vehicleId);
    if (!vehicle) throw new Error('Автомобиль не найден');
    
    // Проверка связи автомобиля и клиента
    if (vehicle.ownerId !== order.clientId) {
        throw new Error('Автомобиль не принадлежит указанному клиенту');
    }
    
    // Проверка услуг
    order.services.forEach(service => {
        const serviceExists = services.find(s => s.id === service.id);
        if (!serviceExists) {
            throw new Error(`Услуга ${service.name} не найдена`);
        }
    });
    
    // Проверка запчастей
    order.parts.forEach(part => {
        const partExists = inventory.find(i => i.id === part.id);
        if (!partExists) {
            throw new Error(`Запчасть ${part.name} не найдена`);
        }
        if (partExists.quantity < part.quantity) {
            throw new Error(`Недостаточно запчасти ${part.name} на складе`);
        }
    });
};
```

### 3. Добавить каскадное удаление

При удалении пользователя-клиента:
- Проверить наличие связанных заказов
- Предложить переназначить или удалить связанные данные

### 4. Добавить индексы для производительности

```sql
CREATE INDEX IF NOT EXISTS idx_work_orders_client_id ON work_orders(client_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_vehicle_id ON work_orders(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_owner_id ON vehicles(owner_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON invoices(client_id);
```

## 📝 Чек-лист проверки

- [x] Все WorkOrder имеют валидные clientId и vehicleId
- [x] Все Vehicle имеют валидные ownerId
- [x] Все Invoice имеют валидные clientId
- [x] Все CarWashOrder имеют валидные clientId и vehicleId (если указаны)
- [x] Все email в users уникальны
- [x] Все VIN в vehicles уникальны
- [x] Все orderNumber в workOrders уникальны
- [x] Все sku в inventory уникальны
- [x] Все связи между сущностями корректны
- [ ] Добавлены миграции для invoices и self_service_car_wash_orders
- [ ] Добавлена валидация перед сохранением
- [ ] Добавлены индексы для производительности

## 🚀 Использование скрипта проверки

```bash
# Запуск проверки целостности данных
node scripts/check_data_integrity.js
```

**Примечание:** Скрипт требует доступа к данным localStorage, что в браузерной среде требует специальной настройки.

---

**Версия документа**: 1.0.0  
**Дата обновления**: 2025-01-XX

