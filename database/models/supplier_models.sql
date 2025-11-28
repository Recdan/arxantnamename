-- ============================================
-- МОДЕЛИ: Поставщики и заказы поставщику
-- ============================================

-- Таблица suppliers
--  id, name, api_endpoint_url, контакты, статус

-- Таблица purchase_orders
--  id, supplier_id, external_id, status(created|sent|received|cancelled), total_cost, currency, timestamps

-- Таблица purchase_order_items
--  id, purchase_order_id, product_name, part_number, quantity, cost_price



