# 🔧 Блок 3: Глубокая Модернизация Функционала CRM

## 🎯 Обзор

Блок 3 добавляет взаимосвязанный функционал для современного автосервиса:
- Управление ресурсами (подъемники, посты)
- Автоматическое управление заказами
- Полная история клиента и транспортного средства

## 📁 Структура файлов

```
database/
├── migrations/
│   ├── 003_create_resources_and_appointments.sql  # Ресурсы и записи
│   └── 004_update_inventory_for_auto_ordering.sql # Обновление склада
src/
├── services/
│   ├── InventoryAutoOrderService.ts              # Автоматические заказы
│   └── VehicleHistoryService.ts                   # История ТС
└── components/
    └── VehicleHistoryTimeline.tsx                 # UI таймлайна
```

## 🗄️ База данных

### 1. Таблица Resources (Ресурсы)

```sql
CREATE TABLE resources (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255),              -- "Подъемник 1", "Пост диагностики"
    type VARCHAR(50),               -- 'lift', 'bay', 'tool', 'wash', 'other'
    is_active BOOLEAN,
    capacity INTEGER,                -- Сколько одновременно может обслуживать
    location VARCHAR(255)
);
```

**Типы ресурсов:**
- `lift` - Подъемник
- `bay` - Пост ремонта/диагностики
- `tool` - Инструмент
- `wash` - Мойка
- `other` - Другое

### 2. Обновление Appointments

Теперь запись требует:
- `resource_id` - Привязка к ресурсу (подъемник, пост)
- `employee_id` - Назначенный мастер
- `duration_minutes` - Длительность записи

При создании записи проверяется доступность **и ресурса, и мастера**.

### 3. Обновление Inventory

Новые поля:
- `min_stock_level` - Минимальный остаток для автозаказа
- `reorder_quantity` - Количество для заказа
- `auto_reorder_enabled` - Включен ли автозаказ
- `supplier_id` - Привязка к поставщику

## 🤖 Автоматическое управление заказами

### InventoryAutoOrderService

Сервис автоматически создает черновики заказов при низком остатке.

**Как работает:**

1. **Проверка склада** (вызывается ежедневно как Cron Job):
   ```typescript
   InventoryAutoOrderService.runDailyCheck();
   ```

2. **Условия для автозаказа:**
   - `auto_reorder_enabled === true`
   - `quantity <= min_stock_level`
   - Указан `supplier_id`

3. **Создание черновика:**
   - Группировка по поставщикам
   - Расчет количества (`reorder_quantity`)
   - Расчет стоимости (80% от розничной цены)

4. **Одобрение и отправка:**
   ```typescript
   InventoryAutoOrderService.approveAndSendOrder(orderId);
   // Автоматически вызывает SupplierApiService
   ```

**Интеграция:**
- Связан с `SupplierApiService` из Блока 1
- После получения заказа (`status: 'received'`) автоматически пополняет склад

## 📊 Полная история транспортного средства

### VehicleHistoryService

Агрегирует данные из всех таблиц:

1. **WorkOrders** - Все заказ-наряды
2. **Services** - Каждая услуга как отдельное событие
3. **Parts** - Каждая установленная запчасть
4. **Appointments** - Все записи (включая отмененные)

**Структура истории:**

```typescript
interface VehicleHistory {
    vehicleInfo: { brand, model, year, plate, vin };
    ownerInfo: { id, name };
    timeline: HistoryEvent[];  // Хронология событий
    statistics: {
        totalOrders,
        totalSpent,
        totalServices,
        totalPartsReplaced,
        lastServiceDate
    };
}
```

**Типы событий:**
- `work_order` - Заказ-наряд
- `service` - Отдельная услуга
- `part_replacement` - Замена запчасти
- `appointment` - Запись на прием

### UI Компонент: VehicleHistoryTimeline

Красивый таймлайн с:
- Иконками для каждого типа события
- Цветовой кодировкой статусов
- Статистикой в карточках
- Кликабельными событиями

## 💻 Использование

### Автоматические заказы

```typescript
// Ежедневная проверка (в реальной системе - Cron Job)
const result = await InventoryAutoOrderService.runDailyCheck();
// result: { checked, lowStock, ordersCreated }

// Получить черновики
const drafts = InventoryAutoOrderService.getDraftOrders();

// Одобрить и отправить
await InventoryAutoOrderService.approveAndSendOrder(orderId);
```

### История транспортного средства

```typescript
// Полная история
const history = VehicleHistoryService.getVehicleHistory(
    vehicleId,
    workOrders,
    appointments,
    vehicles,
    users
);

// История клиента (все его автомобили)
const clientHistory = VehicleHistoryService.getClientHistory(
    clientId,
    workOrders,
    appointments,
    vehicles,
    users
);
```

### UI интеграция

```tsx
<VehicleHistoryTimeline 
    history={vehicleHistory}
    onEventClick={(event) => {
        // Открыть заказ-наряд или запись
        if (event.metadata?.orderId) {
            openWorkOrderEditModal(order);
        }
    }}
/>
```

## 🔄 Взаимосвязи

### Цепочка автоматизации:

1. **Склад** → Проверка остатков
2. **InventoryAutoOrderService** → Создание черновика заказа
3. **Менеджер** → Одобряет заказ
4. **SupplierApiService** → Отправка поставщику
5. **Поставщик** → Доставляет товар
6. **Статус → 'received'** → Автоматическое пополнение склада

### Интеграция с другими модулями:

- **Блок 1 (Поставщики)**: `SupplierApiService` используется для отправки заказов
- **Блок 2 (ИИ-Механик)**: `ScheduleService` проверяет доступность ресурсов
- **Зарплата**: Учитываются все завершенные заказ-наряды
- **Календарь**: Отображает записи с привязкой к ресурсам

## 📈 Статистика и аналитика

История содержит:
- Общее количество заказов
- Сумму потраченную клиентом
- Количество услуг
- Количество замененных запчастей
- Дату последнего обслуживания

Все данные агрегируются в реальном времени при запросе.

## ⚠️ Важные замечания

1. **Cron Job**: `runDailyCheck()` должен вызываться автоматически (ежедневно). В текущей реализации вызывается вручную из UI.

2. **Ресурсы**: При создании записи нужно проверять доступность ресурса и мастера одновременно.

3. **История**: Данные агрегируются "на лету" из localStorage. В продакшене нужна оптимизация (кэширование, индексы БД).

4. **Автозаказ**: Черновики заказов хранятся в localStorage. В реальной системе нужна таблица `purchase_order_drafts`.

## 🚀 Дальнейшее развитие

- [ ] Визуальный календарь с отображением загрузки ресурсов
- [ ] Уведомления менеджерам о черновиках заказов
- [ ] Интеграция с реальным Cron Job (Node.js, Python)
- [ ] Графики расходов клиента
- [ ] Рекомендации на основе истории (следующее ТО)

---

**Версия:** 1.0.0  
**Статус:** Базовый функционал готов к использованию

