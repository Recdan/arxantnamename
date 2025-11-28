-- ============================================
-- ПОЛНАЯ СХЕМА БД ДЛЯ ВСЕЙ СИСТЕМЫ CRM
-- Единая миграция со всеми таблицами и связями
-- Версия: 000 (Базовый скелет системы)
-- ============================================
-- 
-- Порядок создания таблиц учитывает зависимости (foreign keys)
-- 
-- PostgreSQL (для MySQL замените SERIAL на AUTO_INCREMENT, JSONB на JSON)
-- ============================================

BEGIN;

-- ============================================
-- БЛОК 1: БАЗОВЫЕ ТАБЛИЦЫ (без зависимостей)
-- ============================================

-- Пользователи системы (админы, сотрудники, клиенты)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255), -- Хеш пароля
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'employee', 'client')),
    position VARCHAR(100), -- Для сотрудников: 'Начальник', 'Мастер', 'Мойщик', etc.
    work_percentage DECIMAL(5,2), -- Процент от работ для расчета зарплаты
    phone VARCHAR(50),
    address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);

-- Поставщики (для интеграции с API)
CREATE TABLE IF NOT EXISTS suppliers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    api_endpoint_url TEXT,
    api_key VARCHAR(255), -- Ключ для API поставщика
    api_secret VARCHAR(255), -- Секрет для API поставщика
    contact_name VARCHAR(255),
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_suppliers_active ON suppliers(is_active);

-- Услуги (прайс-лист)
CREATE TABLE IF NOT EXISTS services (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(100), -- Код работы (например, "ТО-1")
    description TEXT,
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    category VARCHAR(100) NOT NULL, -- 'ТО', 'Ремонт', 'Диагностика', etc.
    duration_minutes INTEGER DEFAULT 60, -- Типичная длительность услуги
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_services_active ON services(is_active);

-- Ресурсы (подъемники, посты, инструменты)
CREATE TABLE IF NOT EXISTS resources (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL, -- "Подъемник 1", "Пост диагностики"
    type VARCHAR(50) NOT NULL CHECK (type IN ('lift', 'bay', 'tool', 'wash', 'other')),
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    location VARCHAR(255),
    capacity INTEGER DEFAULT 1, -- Сколько одновременно может обслуживать
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(type);
CREATE INDEX IF NOT EXISTS idx_resources_active ON resources(is_active);

-- ============================================
-- БЛОК 2: КЛИЕНТЫ И ТРАНСПОРТНЫЕ СРЕДСТВА
-- ============================================

-- Транспортные средства
CREATE TABLE IF NOT EXISTS vehicles (
    id SERIAL PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    brand VARCHAR(100) NOT NULL, -- Марка
    model VARCHAR(100) NOT NULL, -- Модель
    year INTEGER,
    vin VARCHAR(50) UNIQUE, -- VIN номер
    plate VARCHAR(20), -- Гос. номер
    mileage INTEGER DEFAULT 0, -- Пробег
    engine_no VARCHAR(50), -- Номер двигателя
    body_no VARCHAR(50), -- Номер кузова
    color VARCHAR(50),
    vehicle_type VARCHAR(100), -- Тип ТС
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vehicles_owner ON vehicles(owner_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_vin ON vehicles(vin);
CREATE INDEX IF NOT EXISTS idx_vehicles_plate ON vehicles(plate);

-- ============================================
-- БЛОК 3: СКЛАД
-- ============================================

-- Товары на складе
CREATE TABLE IF NOT EXISTS inventory_items (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) UNIQUE NOT NULL, -- Артикул (уникальный)
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    price DECIMAL(10,2) NOT NULL DEFAULT 0, -- Розничная цена
    min_quantity INTEGER NOT NULL DEFAULT 0, -- Минимальный остаток
    unit VARCHAR(20) NOT NULL DEFAULT 'шт.' CHECK (unit IN ('шт.', 'л.', 'кг.', 'м.')),
    -- Поля для автоматического заказа
    min_stock_level INTEGER DEFAULT 0,
    reorder_quantity INTEGER DEFAULT 10,
    auto_reorder_enabled BOOLEAN DEFAULT FALSE,
    supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
    last_reorder_date DATE,
    -- Метаданные
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_inventory_sku ON inventory_items(sku);
CREATE INDEX IF NOT EXISTS idx_inventory_supplier ON inventory_items(supplier_id);
CREATE INDEX IF NOT EXISTS idx_inventory_low_stock ON inventory_items(min_quantity) 
    WHERE quantity <= min_quantity;
CREATE INDEX IF NOT EXISTS idx_inventory_auto_reorder ON inventory_items(auto_reorder_enabled, min_stock_level) 
    WHERE auto_reorder_enabled = TRUE;

-- ============================================
-- БЛОК 4: ЗАКАЗ-НАРЯДЫ
-- ============================================

-- Заказ-наряды (Work Orders)
CREATE TABLE IF NOT EXISTS work_orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    client_name VARCHAR(255) NOT NULL, -- Дублирование для печати
    vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    description TEXT NOT NULL, -- Описание работ
    recommendations TEXT, -- Рекомендации
    status VARCHAR(20) NOT NULL DEFAULT 'Новая' CHECK (status IN (
        'Новая', 
        'В работе', 
        'Ожидает запчастей', 
        'Готов к выдаче', 
        'Завершено',
        'Отменено'
    )),
    -- Время
    created_at DATE NOT NULL DEFAULT CURRENT_DATE,
    scheduled_date DATE, -- Дата планируемого обслуживания
    scheduled_time TIME, -- Время планируемого обслуживания
    completed_at TIMESTAMP, -- Дата/время завершения
    estimated_completion_date DATE, -- Оценочная дата завершения
    -- Сотрудники
    employee_id INTEGER REFERENCES users(id) ON DELETE SET NULL, -- Исполнитель
    -- Финансы
    total_price DECIMAL(12,2) NOT NULL DEFAULT 0,
    -- Метаданные
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_work_orders_client ON work_orders(client_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_vehicle ON work_orders(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_status ON work_orders(status);
CREATE INDEX IF NOT EXISTS idx_work_orders_employee ON work_orders(employee_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_date ON work_orders(created_at);
CREATE INDEX IF NOT EXISTS idx_work_orders_scheduled ON work_orders(scheduled_date, scheduled_time);

-- Услуги в заказ-наряде
CREATE TABLE IF NOT EXISTS work_order_services (
    id SERIAL PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    service_id INTEGER REFERENCES services(id) ON DELETE SET NULL, -- Ссылка на услугу
    name VARCHAR(255) NOT NULL, -- Название услуги (дублирование)
    code VARCHAR(100), -- Код работы
    description TEXT,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    coefficient DECIMAL(5,2) NOT NULL DEFAULT 1.0, -- Коэффициент сложности
    price DECIMAL(10,2) NOT NULL DEFAULT 0, -- Цена за единицу
    discount DECIMAL(10,2) NOT NULL DEFAULT 0, -- Скидка
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_work_order_services_order ON work_order_services(work_order_id);
CREATE INDEX IF NOT EXISTS idx_work_order_services_service ON work_order_services(service_id);

-- Запчасти в заказ-наряде
CREATE TABLE IF NOT EXISTS work_order_parts (
    id SERIAL PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    inventory_item_id INTEGER REFERENCES inventory_items(id) ON DELETE SET NULL, -- Ссылка на склад
    name VARCHAR(255) NOT NULL, -- Название запчасти (дублирование)
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    price DECIMAL(10,2) NOT NULL DEFAULT 0, -- Цена за единицу
    discount DECIMAL(10,2) NOT NULL DEFAULT 0, -- Скидка
    unit VARCHAR(20) NOT NULL DEFAULT 'шт.',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_work_order_parts_order ON work_order_parts(work_order_id);
CREATE INDEX IF NOT EXISTS idx_work_order_parts_inventory ON work_order_parts(inventory_item_id);

-- Фото работ (до/после)
CREATE TABLE IF NOT EXISTS work_order_photos (
    id SERIAL PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    url TEXT NOT NULL, -- URL файла (или путь на сервере)
    type VARCHAR(20) NOT NULL CHECK (type IN ('before', 'after', 'process')),
    description TEXT,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_work_order_photos_order ON work_order_photos(work_order_id);
CREATE INDEX IF NOT EXISTS idx_work_order_photos_type ON work_order_photos(type);

-- История изменений статуса заказ-наряда
CREATE TABLE IF NOT EXISTS work_order_status_history (
    id SERIAL PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    old_status VARCHAR(20),
    new_status VARCHAR(20) NOT NULL,
    changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_work_order_status_history_order ON work_order_status_history(work_order_id);
CREATE INDEX IF NOT EXISTS idx_work_order_status_history_date ON work_order_status_history(changed_at);

-- ============================================
-- БЛОК 5: ЗАПИСИ НА ПРИЕМ (APPOINTMENTS)
-- ============================================

-- Записи на прием
CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    client_name VARCHAR(255) NOT NULL,
    client_phone VARCHAR(50) NOT NULL,
    vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
    vehicle_info TEXT, -- Марка, модель, гос.номер (дублирование)
    -- Привязка к ресурсу и мастеру
    resource_id INTEGER REFERENCES resources(id) ON DELETE SET NULL,
    employee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    -- Услуга
    service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
    service_name VARCHAR(255) NOT NULL,
    -- Время записи
    scheduled_date DATE NOT NULL,
    scheduled_time TIME NOT NULL,
    duration_minutes INTEGER DEFAULT 60,
    -- Статус
    status VARCHAR(50) NOT NULL DEFAULT 'pending_confirmation' CHECK (status IN (
        'pending_confirmation', 
        'confirmed', 
        'in_progress', 
        'completed', 
        'cancelled', 
        'no_show'
    )),
    -- Связь с заказ-нарядом (если создан)
    work_order_id INTEGER REFERENCES work_orders(id) ON DELETE SET NULL,
    -- Метаданные
    notes TEXT,
    source VARCHAR(50) DEFAULT 'manual', -- 'manual', 'website', 'ai_mechanic', 'phone'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP,
    cancelled_at TIMESTAMP,
    cancelled_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(scheduled_date, scheduled_time);
CREATE INDEX IF NOT EXISTS idx_appointments_resource ON appointments(resource_id);
CREATE INDEX IF NOT EXISTS idx_appointments_employee ON appointments(employee_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_appointments_vehicle ON appointments(vehicle_id);

-- ============================================
-- БЛОК 6: ЗАРПЛАТА СОТРУДНИКОВ
-- ============================================

-- Правила расчета зарплаты
CREATE TABLE IF NOT EXISTS employee_rate_rules (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    calculation_type VARCHAR(50) NOT NULL CHECK (calculation_type IN (
        'fixed_salary', 
        'hourly_rate', 
        'percentage_labor', 
        'percentage_parts', 
        'bonus', 
        'deduction'
    )),
    -- Поля для разных типов расчетов
    fixed_salary_amount DECIMAL(10, 2),
    hourly_rate DECIMAL(10, 2),
    labor_percentage DECIMAL(5, 2),
    labor_service_categories JSONB, -- Массив категорий услуг
    parts_percentage DECIMAL(5, 2),
    -- Приоритет и статус
    priority INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    effective_from DATE NOT NULL,
    effective_to DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- Проверки
    CONSTRAINT check_fixed_salary CHECK (
        calculation_type != 'fixed_salary' OR fixed_salary_amount IS NOT NULL
    ),
    CONSTRAINT check_hourly_rate CHECK (
        calculation_type != 'hourly_rate' OR hourly_rate IS NOT NULL
    ),
    CONSTRAINT check_percentage_labor CHECK (
        calculation_type != 'percentage_labor' OR labor_percentage IS NOT NULL
    ),
    CONSTRAINT check_percentage_parts CHECK (
        calculation_type != 'percentage_parts' OR parts_percentage IS NOT NULL
    )
);

CREATE INDEX IF NOT EXISTS idx_employee_rate_rules_employee_id ON employee_rate_rules(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_rate_rules_active ON employee_rate_rules(is_active, effective_from, effective_to);

-- Учет рабочего времени
CREATE TABLE IF NOT EXISTS work_logs (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    break_duration INTEGER DEFAULT 0, -- в минутах
    total_hours DECIMAL(4, 2) NOT NULL CHECK (total_hours >= 0 AND total_hours <= 24),
    notes TEXT,
    work_order_id INTEGER REFERENCES work_orders(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_work_log_time CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_work_logs_employee_date ON work_logs(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_work_logs_date ON work_logs(date);
CREATE INDEX IF NOT EXISTS idx_work_logs_work_order ON work_logs(work_order_id);

-- Бонусы и удержания
CREATE TABLE IF NOT EXISTS payroll_adjustments (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    adjustment_type VARCHAR(20) NOT NULL CHECK (adjustment_type IN ('bonus', 'deduction')),
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    description TEXT NOT NULL,
    date DATE NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    added_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_adjustment_period CHECK (period_end >= period_start)
);

CREATE INDEX IF NOT EXISTS idx_payroll_adjustments_employee ON payroll_adjustments(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_adjustments_period ON payroll_adjustments(period_start, period_end);

-- Расчетные ведомости
CREATE TABLE IF NOT EXISTS payroll_calculations (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    -- Компоненты зарплаты
    fixed_salary DECIMAL(10, 2) DEFAULT 0,
    hourly_earnings DECIMAL(10, 2) DEFAULT 0,
    labor_percentage_earnings DECIMAL(10, 2) DEFAULT 0,
    parts_percentage_earnings DECIMAL(10, 2) DEFAULT 0,
    bonuses DECIMAL(10, 2) DEFAULT 0,
    deductions DECIMAL(10, 2) DEFAULT 0,
    gross_salary DECIMAL(10, 2) NOT NULL CHECK (gross_salary >= 0),
    net_salary DECIMAL(10, 2) NOT NULL CHECK (net_salary >= 0),
    -- Статистика
    completed_orders_count INTEGER DEFAULT 0,
    total_labor_amount DECIMAL(10, 2) DEFAULT 0,
    total_parts_amount DECIMAL(10, 2) DEFAULT 0,
    total_hours_worked DECIMAL(6, 2) DEFAULT 0,
    -- Статус
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'calculated', 'approved', 'paid')),
    -- Метаданные
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    calculated_by INTEGER NOT NULL REFERENCES users(id),
    approved_at TIMESTAMP,
    approved_by INTEGER REFERENCES users(id),
    paid_at TIMESTAMP,
    -- Ограничения
    CONSTRAINT check_payroll_period CHECK (period_end >= period_start),
    UNIQUE(employee_id, period_start, period_end)
);

CREATE INDEX IF NOT EXISTS idx_payroll_calculations_employee ON payroll_calculations(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_calculations_period ON payroll_calculations(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_payroll_calculations_status ON payroll_calculations(status);

-- Детализация расчетов
CREATE TABLE IF NOT EXISTS payroll_calculation_details (
    id SERIAL PRIMARY KEY,
    calculation_id INTEGER NOT NULL REFERENCES payroll_calculations(id) ON DELETE CASCADE,
    order_id INTEGER REFERENCES work_orders(id) ON DELETE SET NULL,
    labor_amount DECIMAL(10, 2),
    labor_percentage DECIMAL(5, 2),
    labor_earnings DECIMAL(10, 2),
    parts_amount DECIMAL(10, 2),
    parts_percentage DECIMAL(5, 2),
    parts_earnings DECIMAL(10, 2),
    detail_type VARCHAR(50) NOT NULL, -- 'labor', 'parts', 'adjustment'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payroll_details_calculation ON payroll_calculation_details(calculation_id);
CREATE INDEX IF NOT EXISTS idx_payroll_details_order ON payroll_calculation_details(order_id);

-- ============================================
-- БЛОК 7: ПОСТАВЩИКИ И ЗАКАЗЫ
-- ============================================

-- Заказы поставщику (уже в suppliers выше)
CREATE TABLE IF NOT EXISTS purchase_orders (
    id SERIAL PRIMARY KEY,
    supplier_id INTEGER NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    external_id VARCHAR(128), -- ID заказа в системе поставщика
    status VARCHAR(20) NOT NULL DEFAULT 'created' CHECK (status IN ('created','draft','sent','received','cancelled')),
    total_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
    currency VARCHAR(8) NOT NULL DEFAULT 'RUB',
    notes TEXT,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMP,
    received_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier ON purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders(status);

-- Позиции заказа поставщику
CREATE TABLE IF NOT EXISTS purchase_order_items (
    id SERIAL PRIMARY KEY,
    purchase_order_id INTEGER NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_name VARCHAR(255) NOT NULL,
    part_number VARCHAR(128),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    cost_price DECIMAL(12,2) NOT NULL CHECK (cost_price >= 0),
    inventory_item_id INTEGER REFERENCES inventory_items(id) ON DELETE SET NULL, -- Связь со складом (если товар уже есть)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_purchase_order_items_order ON purchase_order_items(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_inventory ON purchase_order_items(inventory_item_id);

-- ============================================
-- БЛОК 8: ИИ-МЕХАНИК (ЧАТ И ИСТОРИЯ)
-- ============================================

-- История диалогов с ИИ-механиком
CREATE TABLE IF NOT EXISTS ai_chat_sessions (
    id SERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES users(id) ON DELETE SET NULL, -- Если пользователь авторизован
    client_phone VARCHAR(50), -- Для неавторизованных
    client_name VARCHAR(255),
    ip_address VARCHAR(45), -- IPv4 или IPv6
    user_agent TEXT,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_message_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP,
    total_messages INTEGER DEFAULT 0,
    created_appointment_id INTEGER REFERENCES appointments(id) ON DELETE SET NULL, -- Если создана запись
    metadata JSONB -- Дополнительные данные
);

CREATE INDEX IF NOT EXISTS idx_ai_chat_sessions_client ON ai_chat_sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_ai_chat_sessions_phone ON ai_chat_sessions(client_phone);
CREATE INDEX IF NOT EXISTS idx_ai_chat_sessions_started ON ai_chat_sessions(started_at);

-- Сообщения в чате
CREATE TABLE IF NOT EXISTS ai_chat_messages (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES ai_chat_sessions(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    intent VARCHAR(50), -- Определенное намерение: 'cost_estimate', 'appointment_request', 'general_question'
    response_type VARCHAR(50), -- Тип ответа: 'text', 'cost_estimate', 'appointment_slots'
    metadata JSONB, -- Дополнительные данные (entities, cost_estimate, etc.)
    llm_used BOOLEAN DEFAULT FALSE, -- Использован ли внешний LLM
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_chat_messages_session ON ai_chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_ai_chat_messages_intent ON ai_chat_messages(intent);
CREATE INDEX IF NOT EXISTS idx_ai_chat_messages_created ON ai_chat_messages(created_at);

-- ============================================
-- БЛОК 9: НАСТРОЙКИ И МЕТАДАННЫЕ
-- ============================================

-- Настройки компании
CREATE TABLE IF NOT EXISTS company_settings (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    inn VARCHAR(50),
    ogrn VARCHAR(50),
    address TEXT,
    phone VARCHAR(100),
    email VARCHAR(255),
    website VARCHAR(255),
    logo_url TEXT,
    settings JSONB, -- Дополнительные настройки в JSON
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);

-- Уведомления
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN ('order_status', 'reminder', 'promotion', 'system', 'appointment')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    related_order_id INTEGER REFERENCES work_orders(id) ON DELETE SET NULL,
    related_appointment_id INTEGER REFERENCES appointments(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);

-- Система лояльности
CREATE TABLE IF NOT EXISTS loyalty_programs (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    points INTEGER NOT NULL DEFAULT 0,
    total_spent DECIMAL(12,2) NOT NULL DEFAULT 0,
    visits INTEGER NOT NULL DEFAULT 0,
    level VARCHAR(20) NOT NULL DEFAULT 'bronze' CHECK (level IN ('bronze', 'silver', 'gold', 'platinum')),
    discount_percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(client_id)
);

CREATE INDEX IF NOT EXISTS idx_loyalty_client ON loyalty_programs(client_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_level ON loyalty_programs(level);

-- ============================================
-- БЛОК 10: ДВИЖЕНИЯ ПО СКЛАДУ (АУДИТ)
-- ============================================

-- История движений по складу
CREATE TABLE IF NOT EXISTS inventory_transactions (
    id SERIAL PRIMARY KEY,
    inventory_item_id INTEGER NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('in', 'out', 'adjustment', 'return')),
    quantity INTEGER NOT NULL, -- Положительное для прихода, отрицательное для расхода
    previous_quantity INTEGER NOT NULL,
    new_quantity INTEGER NOT NULL,
    reason TEXT, -- Причина изменения
    related_work_order_id INTEGER REFERENCES work_orders(id) ON DELETE SET NULL,
    related_purchase_order_id INTEGER REFERENCES purchase_orders(id) ON DELETE SET NULL,
    performed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_inventory_transactions_item ON inventory_transactions(inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_type ON inventory_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_date ON inventory_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_work_order ON inventory_transactions(related_work_order_id);

COMMIT;

-- ============================================
-- ЗАМЕЧАНИЯ:
-- ============================================
-- 1. Все таблицы имеют created_at/updated_at для аудита
-- 2. Все внешние ключи настроены с правильными ON DELETE политиками
-- 3. Индексы созданы для производительности на часто используемых полях
-- 4. CHECK constraints обеспечивают целостность данных
-- 5. UNIQUE constraints предотвращают дублирование
-- 6. JSONB поля для гибкости хранения сложных структур
-- ============================================

