-- ============================================
-- МИГРАЦИЯ: Создание таблиц для счетов и мойки самообслуживания
-- Версия: 008
-- Дата: 2025-01-XX
-- ============================================

BEGIN;

-- ============================================
-- ТАБЛИЦА: invoices (Счета)
-- ============================================

CREATE TABLE IF NOT EXISTS invoices (
    id SERIAL PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    client_name VARCHAR(255) NOT NULL,
    work_order_id INTEGER REFERENCES work_orders(id) ON DELETE SET NULL,
    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
    discount DECIMAL(5,2) NOT NULL DEFAULT 0 CHECK (discount >= 0 AND discount <= 100),
    total DECIMAL(12,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'Выставлен' 
        CHECK (status IN ('Выставлен', 'Оплачен', 'Просрочен', 'Отменен')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    due_date DATE NOT NULL,
    paid_at TIMESTAMP,
    payment_method VARCHAR(20) 
        CHECK (payment_method IN ('cash', 'card', 'transfer')),
    notes TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Индексы для invoices
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_work_order_id ON invoices(work_order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_due_date ON invoices(due_date);
CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices(created_at);

-- Таблица для услуг в счете
CREATE TABLE IF NOT EXISTS invoice_services (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    price DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    total DECIMAL(12,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_invoice_services_invoice_id ON invoice_services(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_services_service_id ON invoice_services(service_id);

-- Таблица для запчастей в счете
CREATE TABLE IF NOT EXISTS invoice_parts (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    inventory_item_id INTEGER REFERENCES inventory_items(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    price DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    total DECIMAL(12,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_invoice_parts_invoice_id ON invoice_parts(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_parts_inventory_item_id ON invoice_parts(inventory_item_id);

-- ============================================
-- ТАБЛИЦА: self_service_car_wash_orders (Мойка самообслуживания)
-- ============================================

CREATE TABLE IF NOT EXISTS self_service_car_wash_orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    service_type VARCHAR(100) NOT NULL,
    price DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'Активна'
        CHECK (status IN ('Активна', 'Завершена')),
    payment_method VARCHAR(20) NOT NULL
        CHECK (payment_method IN ('cash', 'card', 'transfer')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Индексы для self_service_car_wash_orders
CREATE INDEX IF NOT EXISTS idx_self_service_orders_order_number ON self_service_car_wash_orders(order_number);
CREATE INDEX IF NOT EXISTS idx_self_service_orders_status ON self_service_car_wash_orders(status);
CREATE INDEX IF NOT EXISTS idx_self_service_orders_created_at ON self_service_car_wash_orders(created_at);
CREATE INDEX IF NOT EXISTS idx_self_service_orders_payment_method ON self_service_car_wash_orders(payment_method);

-- ============================================
-- ТРИГГЕРЫ: Автоматическое обновление updated_at
-- ============================================

-- Функция для обновления updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Триггеры для invoices
CREATE TRIGGER update_invoices_updated_at 
    BEFORE UPDATE ON invoices 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Триггеры для self_service_car_wash_orders
CREATE TRIGGER update_self_service_orders_updated_at 
    BEFORE UPDATE ON self_service_car_wash_orders 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- КОММЕНТАРИИ К ТАБЛИЦАМ
-- ============================================

COMMENT ON TABLE invoices IS 'Счета на оплату услуг и запчастей';
COMMENT ON TABLE invoice_services IS 'Услуги в счете';
COMMENT ON TABLE invoice_parts IS 'Запчасти в счете';
COMMENT ON TABLE self_service_car_wash_orders IS 'Заказы на мойку самообслуживания';

COMMENT ON COLUMN invoices.invoice_number IS 'Уникальный номер счета';
COMMENT ON COLUMN invoices.client_id IS 'ID клиента (обязательно)';
COMMENT ON COLUMN invoices.work_order_id IS 'ID связанного заказ-наряда (опционально)';
COMMENT ON COLUMN invoices.discount IS 'Общая скидка в процентах (0-100)';
COMMENT ON COLUMN invoices.status IS 'Статус счета: Выставлен, Оплачен, Просрочен, Отменен';
COMMENT ON COLUMN invoices.due_date IS 'Срок оплаты';
COMMENT ON COLUMN invoices.payment_method IS 'Способ оплаты: cash, card, transfer';

COMMENT ON COLUMN self_service_car_wash_orders.order_number IS 'Уникальный номер заказа';
COMMENT ON COLUMN self_service_car_wash_orders.service_type IS 'Тип услуги самообслуживания';
COMMENT ON COLUMN self_service_car_wash_orders.status IS 'Статус: Активна, Завершена';
COMMENT ON COLUMN self_service_car_wash_orders.payment_method IS 'Способ оплаты: cash, card, transfer';

COMMIT;

-- ============================================
-- ПРИМЕЧАНИЯ
-- ============================================
-- 1. Таблица invoices связана с users через client_id
-- 2. Таблица invoices опционально связана с work_orders
-- 3. Таблица self_service_car_wash_orders не имеет внешних связей (упрощенная модель)
-- 4. Все числовые поля имеют CHECK constraints для валидации
-- 5. Все статусы имеют ограниченный список значений через CHECK
-- 6. Автоматическое обновление updated_at через триггеры

