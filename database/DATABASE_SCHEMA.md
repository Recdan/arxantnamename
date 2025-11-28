# 🗄️ Полная Схема Базы Данных - CRM Автосервис

## 📊 Обзор

Единая схема БД для всей системы включает **10 основных блоков** с полной взаимосвязанностью через Foreign Keys.

## 🔗 Диаграмма Связей

```
users (Пользователи)
  ├── vehicles (owner_id)
  ├── work_orders (client_id, employee_id, created_by)
  ├── appointments (client_id, employee_id)
  ├── employee_rate_rules (employee_id)
  ├── work_logs (employee_id)
  ├── payroll_calculations (employee_id, calculated_by, approved_by)
  ├── payroll_adjustments (employee_id, added_by)
  └── ai_chat_sessions (client_id)

vehicles (Транспортные средства)
  ├── work_orders (vehicle_id)
  └── appointments (vehicle_id)

services (Услуги)
  ├── work_order_services (service_id)
  └── appointments (service_id)

suppliers (Поставщики)
  ├── inventory_items (supplier_id)
  └── purchase_orders (supplier_id)

inventory_items (Склад)
  ├── work_order_parts (inventory_item_id)
  ├── purchase_order_items (inventory_item_id)
  └── inventory_transactions (inventory_item_id)

work_orders (Заказ-наряды)
  ├── work_order_services (work_order_id)
  ├── work_order_parts (work_order_id)
  ├── work_order_photos (work_order_id)
  ├── work_order_status_history (work_order_id)
  ├── appointments (work_order_id)
  ├── payroll_calculation_details (order_id)
  ├── work_logs (work_order_id)
  └── inventory_transactions (related_work_order_id)

resources (Ресурсы)
  └── appointments (resource_id)

purchase_orders (Заказы поставщику)
  ├── purchase_order_items (purchase_order_id)
  └── inventory_transactions (related_purchase_order_id)
```

## 📋 Детальное описание таблиц

### Блок 1: Базовые таблицы

#### `users` - Пользователи системы
- **Назначение**: Единая таблица для всех типов пользователей
- **Роли**: `admin`, `employee`, `client`
- **Ключевые поля**: `role`, `position`, `work_percentage`
- **Связи**: Используется во всех модулях как базовая сущность

#### `suppliers` - Поставщики
- **Назначение**: Интеграция с API поставщиков
- **Ключевые поля**: `api_endpoint_url`, `api_key`, `api_secret`
- **Связи**: → `inventory_items`, `purchase_orders`

#### `services` - Услуги (Прайс-лист)
- **Назначение**: Каталог услуг автосервиса
- **Ключевые поля**: `category`, `price`, `duration_minutes`
- **Связи**: → `work_order_services`, `appointments`

#### `resources` - Ресурсы
- **Назначение**: Подъемники, посты, инструменты
- **Типы**: `lift`, `bay`, `tool`, `wash`, `other`
- **Связи**: → `appointments`

### Блок 2: Клиенты и ТС

#### `vehicles` - Транспортные средства
- **Назначение**: Автомобили клиентов
- **Ключевые поля**: `owner_id`, `vin` (UNIQUE), `plate`
- **Связи**: 
  - ← `users` (owner_id)
  - → `work_orders`, `appointments`

### Блок 3: Склад

#### `inventory_items` - Товары на складе
- **Назначение**: Учет запчастей и материалов
- **Ключевые поля**: 
  - `sku` (UNIQUE)
  - `quantity`, `min_quantity`
  - `min_stock_level`, `reorder_quantity`, `auto_reorder_enabled`
  - `supplier_id`
- **Связи**: 
  - ← `suppliers`
  - → `work_order_parts`, `purchase_order_items`, `inventory_transactions`

#### `inventory_transactions` - Движения по складу
- **Назначение**: Аудит всех операций со складом
- **Типы**: `in`, `out`, `adjustment`, `return`
- **Связи**: 
  - ← `inventory_items`, `work_orders`, `purchase_orders`, `users`

### Блок 4: Заказ-Наряды

#### `work_orders` - Заказ-наряды
- **Назначение**: Основная сущность заказа на ремонт
- **Статусы**: `Новая`, `В работе`, `Ожидает запчастей`, `Готов к выдаче`, `Завершено`, `Отменено`
- **Ключевые поля**: 
  - `order_number` (UNIQUE)
  - `scheduled_date`, `scheduled_time`
  - `total_price`
- **Связи**: 
  - ← `users` (client_id, employee_id)
  - ← `vehicles`
  - → `work_order_services`, `work_order_parts`, `work_order_photos`, `work_order_status_history`, `appointments`

#### `work_order_services` - Услуги в заказ-наряде
- **Связи**: ← `work_orders`, `services`

#### `work_order_parts` - Запчасти в заказ-наряде
- **Связи**: ← `work_orders`, `inventory_items`

#### `work_order_photos` - Фото работ
- **Типы**: `before`, `after`, `process`
- **Связи**: ← `work_orders`, `users`

#### `work_order_status_history` - История изменений статуса
- **Назначение**: Аудит всех изменений статуса
- **Связи**: ← `work_orders`, `users`

### Блок 5: Записи на прием

#### `appointments` - Записи
- **Назначение**: Планирование обслуживания
- **Статусы**: `pending_confirmation`, `confirmed`, `in_progress`, `completed`, `cancelled`, `no_show`
- **Ключевые поля**: 
  - `resource_id`, `employee_id`
  - `scheduled_date`, `scheduled_time`, `duration_minutes`
  - `source` (manual, website, ai_mechanic, phone)
- **Связи**: 
  - ← `users`, `vehicles`, `resources`, `services`, `work_orders`

### Блок 6: Зарплата

#### `employee_rate_rules` - Правила расчета зарплаты
- **Типы**: `fixed_salary`, `hourly_rate`, `percentage_labor`, `percentage_parts`, `bonus`, `deduction`
- **Связи**: ← `users`

#### `work_logs` - Учет рабочего времени
- **Связи**: ← `users`, `work_orders`

#### `payroll_adjustments` - Бонусы и удержания
- **Связи**: ← `users`

#### `payroll_calculations` - Расчетные ведомости
- **Статусы**: `draft`, `calculated`, `approved`, `paid`
- **UNIQUE**: `(employee_id, period_start, period_end)`
- **Связи**: ← `users`

#### `payroll_calculation_details` - Детализация расчетов
- **Связи**: ← `payroll_calculations`, `work_orders`

### Блок 7: Поставщики и Заказы

#### `purchase_orders` - Заказы поставщику
- **Статусы**: `created`, `draft`, `sent`, `received`, `cancelled`
- **Связи**: 
  - ← `suppliers`, `users` (created_by, approved_by)
  - → `purchase_order_items`

#### `purchase_order_items` - Позиции заказа
- **Связи**: ← `purchase_orders`, `inventory_items`

### Блок 8: ИИ-Механик

#### `ai_chat_sessions` - Сессии чата
- **Назначение**: История диалогов с ИИ-механиком
- **Связи**: ← `users`, `appointments`

#### `ai_chat_messages` - Сообщения
- **Роли**: `user`, `assistant`, `system`
- **Поля**: `intent`, `response_type`, `llm_used`
- **Связи**: ← `ai_chat_sessions`

### Блок 9: Настройки

#### `company_settings` - Настройки компании
- **Назначение**: Реквизиты компании для печати документов

#### `notifications` - Уведомления
- **Типы**: `order_status`, `reminder`, `promotion`, `system`, `appointment`
- **Связи**: ← `users`, `work_orders`, `appointments`

#### `loyalty_programs` - Программа лояльности
- **Уровни**: `bronze`, `silver`, `gold`, `platinum`
- **UNIQUE**: `(client_id)`
- **Связи**: ← `users`

## 🔐 Foreign Keys и Constraints

### Политики ON DELETE:

- **CASCADE**: При удалении родителя удаляются дочерние записи
  - `users` → `vehicles`, `employee_rate_rules`, `work_logs`, `payroll_adjustments`, `payroll_calculations`
  - `work_orders` → `work_order_services`, `work_order_parts`, `work_order_photos`

- **RESTRICT**: Предотвращает удаление если есть связанные записи
  - `suppliers` → `purchase_orders`
  - `users` → `work_orders` (client_id, employee_id)
  - `vehicles` → `work_orders`

- **SET NULL**: При удалении родителя поле становится NULL
  - Большинство опциональных связей

### CHECK Constraints:

- Все `status` поля имеют ограниченный список значений
- Все числовые поля проверяют диапазоны (quantity > 0, price >= 0)
- Проверки дат (period_end >= period_start)

### UNIQUE Constraints:

- `users.email`
- `vehicles.vin`
- `inventory_items.sku`
- `work_orders.order_number`
- `payroll_calculations(employee_id, period_start, period_end)`
- `loyalty_programs.client_id`

## 📈 Индексы для Производительности

Все индексы созданы для:
- Foreign Keys (для быстрых JOIN)
- Часто используемых полей фильтрации (`status`, `date`)
- Поисковых полей (`email`, `vin`, `sku`)
- Составных запросов (`scheduled_date, scheduled_time`)

## 🚀 Применение миграции

```sql
-- PostgreSQL
\i database/migrations/000_full_system_schema.sql

-- MySQL
source database/migrations/000_full_system_schema.sql;

-- psql
psql -U username -d database_name -f database/migrations/000_full_system_schema.sql
```

## ⚠️ Важные замечания

1. **Порядок создания**: Таблицы создаются в правильном порядке с учетом зависимостей
2. **Транзакция**: Вся миграция выполняется в одной транзакции (BEGIN/COMMIT)
3. **Безопасность**: Все пароли хранятся как хеши (`password_hash`)
4. **Аудит**: Все таблицы имеют `created_at`, критичные - `updated_at`
5. **Гибкость**: JSONB поля для расширяемости без миграций

---

**Версия схемы**: 1.0.0  
**Дата создания**: 2025-01-XX  
**Статус**: Production-ready

