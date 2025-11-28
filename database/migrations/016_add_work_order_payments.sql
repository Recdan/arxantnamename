-- ============================================
-- МИГРАЦИЯ 016: Добавление поддержки частичных платежей по заказ-нарядам
-- ============================================
-- 
-- Добавляет:
-- 1. Поля paid_amount и remaining_amount в таблицу work_orders
-- 2. Статус 'Не оплачен' (UNPAID) в enum статусов
-- 3. Таблицу work_order_payments для хранения истории платежей
-- ============================================

BEGIN;

-- ============================================
-- БЛОК 1: Обновление таблицы work_orders
-- ============================================

-- Добавляем поля для отслеживания платежей
ALTER TABLE work_orders 
ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS remaining_amount DECIMAL(12, 2) NOT NULL DEFAULT 0;

-- Обновляем remaining_amount для существующих записей
UPDATE work_orders 
SET remaining_amount = total_price - paid_amount
WHERE remaining_amount = 0 AND total_price > 0;

-- Добавляем статус 'Не оплачен' (UNPAID)
-- Для PostgreSQL нужно пересоздать CHECK constraint
DO $$
BEGIN
    -- Удаляем старый constraint, если он существует
    ALTER TABLE work_orders DROP CONSTRAINT IF EXISTS work_orders_status_check;
    
    -- Создаем новый constraint с добавленным статусом
    ALTER TABLE work_orders 
    ADD CONSTRAINT work_orders_status_check 
    CHECK (status IN (
        'Новая', 
        'В работе', 
        'Ожидает запчастей', 
        'Готов к выдаче', 
        'Завершено',
        'Не оплачен',
        'Отменено'
    ));
END $$;

-- ============================================
-- БЛОК 2: Создание таблицы work_order_payments
-- ============================================

CREATE TABLE IF NOT EXISTS work_order_payments (
    id SERIAL PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(20) NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'card', 'transfer')),
    payment_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Индексы для оптимизации запросов
CREATE INDEX IF NOT EXISTS idx_work_order_payments_order ON work_order_payments(work_order_id);
CREATE INDEX IF NOT EXISTS idx_work_order_payments_date ON work_order_payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_work_order_payments_created_by ON work_order_payments(created_by);

-- ============================================
-- БЛОК 3: Триггер для автоматического обновления remaining_amount
-- ============================================

-- Функция для обновления remaining_amount при изменении paid_amount или total_price
CREATE OR REPLACE FUNCTION update_work_order_remaining_amount()
RETURNS TRIGGER AS $$
BEGIN
    NEW.remaining_amount = NEW.total_price - NEW.paid_amount;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Триггер для автоматического обновления remaining_amount
DROP TRIGGER IF EXISTS trigger_update_remaining_amount ON work_orders;
CREATE TRIGGER trigger_update_remaining_amount
    BEFORE INSERT OR UPDATE OF total_price, paid_amount ON work_orders
    FOR EACH ROW
    EXECUTE FUNCTION update_work_order_remaining_amount();

-- ============================================
-- БЛОК 4: Функция для обновления paid_amount при создании/удалении платежа
-- ============================================

-- Функция для пересчета paid_amount при изменении платежей
CREATE OR REPLACE FUNCTION recalculate_work_order_paid_amount()
RETURNS TRIGGER AS $$
DECLARE
    total_paid DECIMAL(12, 2);
    work_order_total DECIMAL(12, 2);
BEGIN
    -- Вычисляем сумму всех платежей по заказ-наряду
    SELECT COALESCE(SUM(amount), 0) INTO total_paid
    FROM work_order_payments
    WHERE work_order_id = COALESCE(NEW.work_order_id, OLD.work_order_id);
    
    -- Получаем total_price заказ-наряда
    SELECT total_price INTO work_order_total
    FROM work_orders
    WHERE id = COALESCE(NEW.work_order_id, OLD.work_order_id);
    
    -- Обновляем paid_amount и remaining_amount
    UPDATE work_orders
    SET 
        paid_amount = total_paid,
        remaining_amount = work_order_total - total_paid,
        -- Автоматически меняем статус: если было UNPAID и оплачено полностью -> COMPLETED
        -- Если было COMPLETED и появился остаток -> UNPAID
        status = CASE
            WHEN work_order_total - total_paid <= 0 AND status = 'Не оплачен' THEN 'Завершено'
            WHEN work_order_total - total_paid > 0 AND status = 'Завершено' AND total_paid < work_order_total THEN 'Не оплачен'
            ELSE status
        END
    WHERE id = COALESCE(NEW.work_order_id, OLD.work_order_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Триггеры для автоматического пересчета при создании/удалении платежей
DROP TRIGGER IF EXISTS trigger_recalculate_paid_on_insert ON work_order_payments;
CREATE TRIGGER trigger_recalculate_paid_on_insert
    AFTER INSERT ON work_order_payments
    FOR EACH ROW
    EXECUTE FUNCTION recalculate_work_order_paid_amount();

DROP TRIGGER IF EXISTS trigger_recalculate_paid_on_delete ON work_order_payments;
CREATE TRIGGER trigger_recalculate_paid_on_delete
    AFTER DELETE ON work_order_payments
    FOR EACH ROW
    EXECUTE FUNCTION recalculate_work_order_paid_amount();

COMMIT;

