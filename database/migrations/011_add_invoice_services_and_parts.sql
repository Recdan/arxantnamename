-- ============================================
-- МИГРАЦИЯ: Добавление services и parts для счетов
-- Версия: 011
-- Дата: 2025-01-XX
-- ============================================

BEGIN;

-- Добавляем поля subtotal, discount, accountNumber в таблицу invoices
ALTER TABLE invoices
    ADD COLUMN IF NOT EXISTS subtotal DECIMAL(12,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS discount DECIMAL(5,2) DEFAULT 0 CHECK (discount >= 0 AND discount <= 100),
    ADD COLUMN IF NOT EXISTS account_number VARCHAR(255);

-- Создаем таблицу для услуг в счете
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

-- Создаем таблицу для запчастей в счете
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

-- Обновляем существующие счета: устанавливаем subtotal = totalAmount, если subtotal = 0
UPDATE invoices
SET subtotal = total_amount
WHERE subtotal = 0 OR subtotal IS NULL;

COMMIT;

