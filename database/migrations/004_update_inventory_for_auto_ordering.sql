-- ============================================
-- МИГРАЦИЯ 004: Обновление таблицы inventory для автоматического заказа
-- ============================================

BEGIN;

-- Добавляем поля для автоматического управления заказами
-- Если таблица inventory уже существует:
ALTER TABLE inventory_items 
    ADD COLUMN IF NOT EXISTS min_stock_level INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS reorder_quantity INTEGER DEFAULT 10,
    ADD COLUMN IF NOT EXISTS auto_reorder_enabled BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS last_reorder_date DATE,
    ADD COLUMN IF NOT EXISTS supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL;

-- Если таблица создается с нуля, включите эти поля в CREATE TABLE:
/*
CREATE TABLE inventory_items (
    ...
    min_stock_level INTEGER DEFAULT 0,
    reorder_quantity INTEGER DEFAULT 10,
    auto_reorder_enabled BOOLEAN DEFAULT FALSE,
    last_reorder_date DATE,
    supplier_id INTEGER REFERENCES suppliers(id),
    ...
);
*/

CREATE INDEX IF NOT EXISTS idx_inventory_auto_reorder ON inventory_items(auto_reorder_enabled, min_stock_level) 
    WHERE auto_reorder_enabled = TRUE;

COMMIT;

