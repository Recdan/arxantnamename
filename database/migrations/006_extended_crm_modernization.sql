-- ============================================
-- МИГРАЦИЯ 006: Расширенная модернизация CRM
-- Производственная система для современного автосервиса
-- ============================================
-- 
-- Добавляет функционал:
-- 1. VIN-декодер интеграция
-- 2. Умная запись с проверкой загрузки
-- 3. Цифровой цех (планшеты механиков)
-- 4. Интеграция с диагностическими сканерами
-- 5. Автоматическое резервирование склада
-- 6. Клиентский портал и лояльность
-- 7. Предиктивная аналитика
-- 8. BI-дашборды
-- ============================================

BEGIN;

-- ============================================
-- БЛОК 1: VIN-декодер и расширенные данные ТС
-- ============================================

-- Декодированные данные VIN (кеш от внешних API)
CREATE TABLE IF NOT EXISTS vin_decoded_data (
    id SERIAL PRIMARY KEY,
    vin VARCHAR(17) NOT NULL UNIQUE, -- VIN номер (17 символов)
    make VARCHAR(100), -- Марка
    model VARCHAR(100), -- Модель
    year INTEGER, -- Год выпуска
    engine_type VARCHAR(100), -- Тип двигателя (например, "2.0L Turbo")
    engine_code VARCHAR(50), -- Код двигателя
    transmission_type VARCHAR(50), -- Тип КПП
    drive_type VARCHAR(50), -- Привод (AWD, FWD, RWD)
    trim_level VARCHAR(100), -- Комплектация
    body_type VARCHAR(50), -- Тип кузова
    fuel_type VARCHAR(50), -- Тип топлива
    doors INTEGER, -- Количество дверей
    seats INTEGER, -- Количество мест
    -- Дополнительные данные из API (JSON)
    raw_data JSONB, -- Полный ответ от VIN-декодера
    source VARCHAR(50), -- Источник (например, "NHTSA", "VINDecoder")
    decoded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP, -- Когда данные устаревают
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vin_decoded_vin ON vin_decoded_data(vin);
CREATE INDEX IF NOT EXISTS idx_vin_decoded_expires ON vin_decoded_data(expires_at) WHERE expires_at IS NOT NULL;

-- Добавляем связь vehicles с декодированными данными
ALTER TABLE vehicles 
    ADD COLUMN IF NOT EXISTS vin_decoded_id INTEGER REFERENCES vin_decoded_data(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS decoded_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_vehicles_vin_decoded ON vehicles(vin_decoded_id);

-- ============================================
-- БЛОК 2: Расширенная система записи (Умная запись)
-- ============================================

-- Резервирование запчастей для записей
CREATE TABLE IF NOT EXISTS appointment_part_reservations (
    id SERIAL PRIMARY KEY,
    appointment_id INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    inventory_item_id INTEGER NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    reserved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP, -- Автоматическое снятие резерва через N часов
    status VARCHAR(20) NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'confirmed', 'released', 'consumed')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appointment_reservations_appointment ON appointment_part_reservations(appointment_id);
CREATE INDEX IF NOT EXISTS idx_appointment_reservations_inventory ON appointment_part_reservations(inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_appointment_reservations_status ON appointment_part_reservations(status);
CREATE INDEX IF NOT EXISTS idx_appointment_reservations_expires ON appointment_part_reservations(expires_at) WHERE status = 'reserved';

-- Проверка доступности слотов (кеш для оптимизации)
CREATE TABLE IF NOT EXISTS available_slots_cache (
    id SERIAL PRIMARY KEY,
    resource_id INTEGER REFERENCES resources(id) ON DELETE CASCADE,
    employee_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    time_slot TIME NOT NULL, -- Время начала слота
    duration_minutes INTEGER NOT NULL DEFAULT 60,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    blocked_reason TEXT, -- Почему слот недоступен (например, "Нет запчастей")
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL, -- Когда кеш устаревает
    UNIQUE(resource_id, employee_id, date, time_slot)
);

CREATE INDEX IF NOT EXISTS idx_slots_cache_date ON available_slots_cache(date, time_slot);
CREATE INDEX IF NOT EXISTS idx_slots_cache_expires ON available_slots_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_slots_cache_available ON available_slots_cache(is_available, date);

-- ============================================
-- БЛОК 3: Цифровой цех (Планшеты механиков)
-- ============================================

-- Инспекционные чек-листы
CREATE TABLE IF NOT EXISTS inspection_checklists (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL, -- Название чек-листа
    category VARCHAR(100), -- Категория (например, "Приемка", "Диагностика")
    description TEXT,
    items JSONB NOT NULL, -- Массив пунктов чек-листа: [{"id": 1, "text": "Состояние тормозных дисков", "type": "photo|video|text|checkbox"}]
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_checklists_category ON inspection_checklists(category);
CREATE INDEX IF NOT EXISTS idx_checklists_active ON inspection_checklists(is_active);

-- Результаты инспекции (заполненные чек-листы)
CREATE TABLE IF NOT EXISTS work_order_inspections (
    id SERIAL PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    checklist_id INTEGER REFERENCES inspection_checklists(id) ON DELETE SET NULL,
    mechanic_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    results JSONB NOT NULL, -- Результаты проверки: {"item_id": 1, "value": "Хорошее", "photos": ["url1", "url2"]}
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_inspections_work_order ON work_order_inspections(work_order_id);
CREATE INDEX IF NOT EXISTS idx_inspections_mechanic ON work_order_inspections(mechanic_id);
CREATE INDEX IF NOT EXISTS idx_inspections_completed ON work_order_inspections(completed_at);

-- Учет времени механиков (детальный по задачам)
CREATE TABLE IF NOT EXISTS mechanic_time_tracking (
    id SERIAL PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    work_order_service_id INTEGER REFERENCES work_order_services(id) ON DELETE CASCADE, -- Конкретная услуга
    mechanic_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    task_name VARCHAR(255), -- Название задачи
    started_at TIMESTAMP NOT NULL,
    finished_at TIMESTAMP,
    planned_duration_minutes INTEGER, -- Норма-часы из каталога
    actual_duration_minutes INTEGER, -- Фактическое время
    efficiency_percent DECIMAL(5,2), -- Эффективность (planned/actual * 100)
    status VARCHAR(20) NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'paused', 'cancelled')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_time_tracking_work_order ON mechanic_time_tracking(work_order_id);
CREATE INDEX IF NOT EXISTS idx_time_tracking_mechanic ON mechanic_time_tracking(mechanic_id);
CREATE INDEX IF NOT EXISTS idx_time_tracking_status ON mechanic_time_tracking(status);
CREATE INDEX IF NOT EXISTS idx_time_tracking_dates ON mechanic_time_tracking(started_at, finished_at);

-- ============================================
-- БЛОК 4: Интеграция с диагностическими сканерами
-- ============================================

-- DTC коды (Diagnostic Trouble Codes) от сканеров
CREATE TABLE IF NOT EXISTS diagnostic_codes (
    id SERIAL PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    code VARCHAR(10) NOT NULL, -- DTC код (например, "P0301")
    system VARCHAR(100), -- Система (например, "Engine", "ABS")
    description TEXT, -- Расшифровка кода
    severity VARCHAR(20) CHECK (severity IN ('critical', 'warning', 'info')),
    scanner_type VARCHAR(50), -- Тип сканера (например, "Launch", "Autel")
    raw_data JSONB, -- Полные данные от сканера
    read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    cleared_at TIMESTAMP, -- Когда код был очищен
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_diagnostic_codes_work_order ON diagnostic_codes(work_order_id);
CREATE INDEX IF NOT EXISTS idx_diagnostic_codes_code ON diagnostic_codes(code);
CREATE INDEX IF NOT EXISTS idx_diagnostic_codes_severity ON diagnostic_codes(severity);
CREATE INDEX IF NOT EXISTS idx_diagnostic_codes_cleared ON diagnostic_codes(cleared_at) WHERE cleared_at IS NULL;

-- Каталог норма-часов (интеграция с AutoData и аналогами)
CREATE TABLE IF NOT EXISTS labor_norm_catalog (
    id SERIAL PRIMARY KEY,
    service_code VARCHAR(100), -- Код услуги
    vehicle_make VARCHAR(100), -- Марка
    vehicle_model VARCHAR(100), -- Модель
    year_from INTEGER,
    year_to INTEGER,
    engine_type VARCHAR(100),
    labor_hours DECIMAL(5,2) NOT NULL, -- Норма-часы
    description TEXT,
    source VARCHAR(50), -- Источник (например, "AutoData", "Mitchell")
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_labor_norm_make_model ON labor_norm_catalog(vehicle_make, vehicle_model, year_from, year_to);
CREATE INDEX IF NOT EXISTS idx_labor_norm_service ON labor_norm_catalog(service_code);

-- ============================================
-- БЛОК 5: Автоматическое резервирование и списание
-- ============================================

-- Расширяем inventory_transactions для автоматических операций
ALTER TABLE inventory_transactions
    ADD COLUMN IF NOT EXISTS reservation_id INTEGER REFERENCES appointment_part_reservations(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS auto_triggered BOOLEAN DEFAULT FALSE; -- Автоматически создано системой

CREATE INDEX IF NOT EXISTS idx_inventory_trans_reservation ON inventory_transactions(reservation_id);

-- Правила автоматического списания (какая услуга требует какие запчасти)
CREATE TABLE IF NOT EXISTS service_parts_requirements (
    id SERIAL PRIMARY KEY,
    service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    inventory_item_id INTEGER REFERENCES inventory_items(id) ON DELETE CASCADE, -- Конкретная запчасть
    part_name VARCHAR(255), -- Или название запчасти (если еще нет на складе)
    quantity INTEGER NOT NULL DEFAULT 1,
    is_required BOOLEAN NOT NULL DEFAULT TRUE, -- Обязательна ли запчасть
    vehicle_type VARCHAR(50), -- Для какого типа ТС (sedan, suv, etc.)
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_service_parts_service ON service_parts_requirements(service_id);
CREATE INDEX IF NOT EXISTS idx_service_parts_inventory ON service_parts_requirements(inventory_item_id);

-- ============================================
-- БЛОК 6: Клиентский портал и лояльность
-- ============================================

-- Программа лояльности (расширение существующей)
ALTER TABLE loyalty_programs
    ADD COLUMN IF NOT EXISTS points_balance INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS total_spent DECIMAL(10,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS visits_count INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS last_visit_date DATE;

-- История начислений баллов
CREATE TABLE IF NOT EXISTS loyalty_points_history (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    points INTEGER NOT NULL, -- Положительное или отрицательное значение
    reason VARCHAR(255) NOT NULL, -- Причина (например, "Покупка", "Бонус", "Списание")
    related_work_order_id INTEGER REFERENCES work_orders(id) ON DELETE SET NULL,
    expires_at DATE, -- Когда баллы сгорают
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_loyalty_history_client ON loyalty_points_history(client_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_history_expires ON loyalty_points_history(expires_at) WHERE expires_at IS NOT NULL;

-- Цифровая сервисная книжка
CREATE TABLE IF NOT EXISTS digital_service_book (
    id SERIAL PRIMARY KEY,
    vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    work_order_id INTEGER REFERENCES work_orders(id) ON DELETE SET NULL,
    entry_type VARCHAR(50) NOT NULL CHECK (entry_type IN ('service', 'repair', 'inspection', 'note')),
    mileage INTEGER NOT NULL, -- Пробег на момент записи
    date DATE NOT NULL,
    description TEXT NOT NULL,
    services_performed JSONB, -- Список выполненных услуг
    parts_replaced JSONB, -- Список замененных запчастей
    cost DECIMAL(10,2),
    service_station_name VARCHAR(255) DEFAULT 'Архант Сервис',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_service_book_vehicle ON digital_service_book(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_service_book_date ON digital_service_book(date DESC);
CREATE INDEX IF NOT EXISTS idx_service_book_mileage ON digital_service_book(mileage);

-- Рекомендации по ТО (на основе предиктивной аналитики)
CREATE TABLE IF NOT EXISTS maintenance_recommendations (
    id SERIAL PRIMARY KEY,
    vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
    service_name VARCHAR(255), -- Или название услуги
    recommended_mileage INTEGER, -- На каком пробеге рекомендуется
    recommended_date DATE, -- На какую дату
    reason TEXT, -- Почему рекомендуется (например, "Прошло 15,000 км с последней замены масла")
    priority VARCHAR(20) CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'scheduled', 'completed', 'dismissed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_maintenance_rec_vehicle ON maintenance_recommendations(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_rec_status ON maintenance_recommendations(status);
CREATE INDEX IF NOT EXISTS idx_maintenance_rec_date ON maintenance_recommendations(recommended_date);

-- ============================================
-- БЛОК 7: Система уведомлений (расширенная)
-- ============================================

-- Каналы уведомлений
CREATE TABLE IF NOT EXISTS notification_channels (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE, -- 'sms', 'whatsapp', 'email', 'push'
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    config JSONB, -- Конфигурация канала (API ключи, шаблоны)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- История уведомлений (расширение существующей)
ALTER TABLE notifications
    ADD COLUMN IF NOT EXISTS channel VARCHAR(50) REFERENCES notification_channels(name) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS sent_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS read_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'failed', 'read')),
    ADD COLUMN IF NOT EXISTS external_id VARCHAR(255); -- ID в внешней системе (SMS gateway, etc.)

CREATE INDEX IF NOT EXISTS idx_notifications_channel ON notifications(channel);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_sent ON notifications(sent_at);

-- Шаблоны уведомлений
CREATE TABLE IF NOT EXISTS notification_templates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE, -- Идентификатор шаблона
    channel VARCHAR(50) NOT NULL REFERENCES notification_channels(name),
    subject VARCHAR(255), -- Для email
    body_template TEXT NOT NULL, -- Шаблон с переменными {client_name}, {date}, etc.
    variables JSONB, -- Описание переменных для подстановки
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_templates_channel ON notification_templates(channel);
CREATE INDEX IF NOT EXISTS idx_templates_active ON notification_templates(is_active);

-- ============================================
-- БЛОК 8: BI-Аналитика (Метрики и дашборды)
-- ============================================

-- Кеш метрик для BI (предрассчитанные значения)
CREATE TABLE IF NOT EXISTS bi_metrics_cache (
    id SERIAL PRIMARY KEY,
    metric_name VARCHAR(100) NOT NULL, -- Название метрики (например, 'revenue_today', 'mechanic_efficiency')
    metric_value DECIMAL(15,2), -- Числовое значение
    metric_json JSONB, -- Или JSON для сложных метрик
    period_type VARCHAR(20) NOT NULL, -- 'hour', 'day', 'week', 'month', 'year'
    period_start TIMESTAMP NOT NULL,
    period_end TIMESTAMP NOT NULL,
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    UNIQUE(metric_name, period_type, period_start)
);

CREATE INDEX IF NOT EXISTS idx_bi_metrics_name ON bi_metrics_cache(metric_name, period_type);
CREATE INDEX IF NOT EXISTS idx_bi_metrics_expires ON bi_metrics_cache(expires_at);

-- Отчеты "Потерянные клиенты"
CREATE TABLE IF NOT EXISTS lost_customers_reports (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
    last_visit_date DATE NOT NULL,
    expected_visit_date DATE, -- Когда должен был приехать на ТО
    days_since_last_visit INTEGER NOT NULL,
    reason_category VARCHAR(50), -- 'overdue_to', 'no_appointment', 'competitor'
    total_spent DECIMAL(10,2),
    ltv DECIMAL(10,2), -- Lifetime Value
    recommendation TEXT, -- Рекомендация по возврату клиента
    report_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_lost_customers_client ON lost_customers_reports(client_id);
CREATE INDEX IF NOT EXISTS idx_lost_customers_date ON lost_customers_reports(report_date);
CREATE INDEX IF NOT EXISTS idx_lost_customers_days ON lost_customers_reports(days_since_last_visit);

-- ============================================
-- БЛОК 9: Интеграция с поставщиками (расширение)
-- ============================================

-- Сравнение цен поставщиков (кеш результатов поиска)
CREATE TABLE IF NOT EXISTS supplier_price_comparison (
    id SERIAL PRIMARY KEY,
    part_name VARCHAR(255) NOT NULL,
    part_number VARCHAR(100), -- Артикул
    supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
    supplier_name VARCHAR(255), -- Название поставщика
    price DECIMAL(10,2) NOT NULL,
    availability BOOLEAN DEFAULT TRUE,
    delivery_days INTEGER, -- Срок доставки
    raw_data JSONB, -- Полные данные от API поставщика
    searched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL -- Когда данные устаревают
);

CREATE INDEX IF NOT EXISTS idx_supplier_price_part ON supplier_price_comparison(part_name, part_number);
CREATE INDEX IF NOT EXISTS idx_supplier_price_expires ON supplier_price_comparison(expires_at);

-- ============================================
-- БЛОК 10: Индексы производительности
-- ============================================

-- Дополнительные индексы для быстрого поиска
CREATE INDEX IF NOT EXISTS idx_work_orders_status_date ON work_orders(status, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status_date ON appointments(status, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_inventory_low_stock ON inventory_items(min_stock_level) WHERE quantity <= min_stock_level;

COMMIT;

-- ============================================
-- ЗАМЕЧАНИЯ ПО ИСПОЛЬЗОВАНИЮ:
-- ============================================
-- 1. VIN-декодер: При добавлении VIN проверяйте vin_decoded_data, если нет - вызывайте API
-- 2. Резервирование: Автоматически при создании appointment, снятие через expires_at
-- 3. Время механиков: Фиксируется при старте/завершении задачи
-- 4. DTC коды: Импортируются из сканера напрямую в diagnostic_codes
-- 5. Метрики BI: Предрассчитываются фоновыми задачами, кешируются
-- 6. Уведомления: Отправляются через каналы, статусы отслеживаются
-- ============================================

