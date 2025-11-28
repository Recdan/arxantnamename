-- ============================================
-- МИГРАЦИЯ 007: Новый модуль расчета зарплаты (Production Ready)
-- Полностью автоматизированная система расчета
-- ============================================
-- 
-- Заменяет старый модуль новым, безупречно работающим решением
-- Интегрирован с: WorkOrders, Inventory, Workshop (Time Tracking)
-- ============================================

BEGIN;

-- ============================================
-- БЛОК 1: Профили оплаты сотрудников
-- ============================================

-- Новая таблица: Профили оплаты (гибридная модель)
CREATE TABLE IF NOT EXISTS employee_payment_profiles (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    
    -- 1. Базовая часть
    base_salary DECIMAL(10, 2) NOT NULL DEFAULT 0, -- Фиксированный оклад за период
    
    -- 2. Почасовая оплата
    hourly_rate DECIMAL(10, 2) DEFAULT NULL, -- Ставка за фактически отработанный час (из Time Tracking)
    
    -- 3. Сдельная часть (комиссии)
    commission_services_percent DECIMAL(5, 2) DEFAULT NULL, -- % от стоимости выполненных работ (например, 40%)
    commission_parts_profit_percent DECIMAL(5, 2) DEFAULT NULL, -- % от прибыли (маржи) проданных запчастей (например, 10%)
    
    -- 4. Нормо-часы
    rate_per_standard_hour DECIMAL(10, 2) DEFAULT NULL, -- Фиксированная оплата за каждый закрытый нормо-час
    
    -- 5. KPI и бонусы (будущие расширения)
    kpi_bonus_rules JSONB DEFAULT '{}'::jsonb, -- Правила KPI: {"rating_bonus": {"threshold": 4.8, "amount": 5000}, ...}
    
    -- 6. Стандартные вычеты
    default_deductions JSONB DEFAULT '[]'::jsonb, -- Массив: [{"type": "advance", "amount": 20000}, ...]
    
    -- Метаданные
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
    effective_to DATE DEFAULT NULL, -- NULL = бессрочно
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Валидация: хотя бы один способ оплаты должен быть указан
    CONSTRAINT check_payment_profile CHECK (
        base_salary > 0 OR 
        hourly_rate IS NOT NULL OR 
        commission_services_percent IS NOT NULL OR 
        commission_parts_profit_percent IS NOT NULL OR 
        rate_per_standard_hour IS NOT NULL
    )
);

CREATE INDEX IF NOT EXISTS idx_payment_profiles_employee ON employee_payment_profiles(employee_id);
CREATE INDEX IF NOT EXISTS idx_payment_profiles_active ON employee_payment_profiles(is_active, effective_from, effective_to);

-- ============================================
-- БЛОК 2: Логи расчетов (история)
-- ============================================

-- Детальный лог всех расчетов (для прозрачности и аудита)
CREATE TABLE IF NOT EXISTS payroll_logs (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    -- Исходные данные для расчета
    profile_snapshot JSONB NOT NULL, -- Копия профиля оплаты на момент расчета
    
    -- Компоненты расчета (детализированные)
    base_salary DECIMAL(10, 2) DEFAULT 0,
    
    -- Почасовая часть
    actual_hours_worked DECIMAL(8, 2) DEFAULT 0,
    hourly_rate_applied DECIMAL(10, 2) DEFAULT 0,
    hourly_earnings DECIMAL(10, 2) DEFAULT 0,
    
    -- Сдельная часть (работы)
    services_count INTEGER DEFAULT 0,
    total_services_cost DECIMAL(10, 2) DEFAULT 0,
    commission_services_percent_applied DECIMAL(5, 2) DEFAULT 0,
    services_commission DECIMAL(10, 2) DEFAULT 0,
    
    -- Сдельная часть (запчасти)
    parts_count INTEGER DEFAULT 0,
    total_parts_profit DECIMAL(10, 2) DEFAULT 0, -- Общая маржа (retail - cost)
    commission_parts_percent_applied DECIMAL(5, 2) DEFAULT 0,
    parts_commission DECIMAL(10, 2) DEFAULT 0,
    
    -- Нормо-часы
    standard_hours_total DECIMAL(8, 2) DEFAULT 0,
    rate_per_standard_hour_applied DECIMAL(10, 2) DEFAULT 0,
    standard_hours_payment DECIMAL(10, 2) DEFAULT 0,
    
    -- Вычеты
    deductions_total DECIMAL(10, 2) DEFAULT 0,
    deductions_detail JSONB DEFAULT '[]'::jsonb, -- Детализация вычетов
    
    -- Итого
    gross_salary DECIMAL(10, 2) NOT NULL DEFAULT 0, -- До вычетов
    net_salary DECIMAL(10, 2) NOT NULL DEFAULT 0, -- К выплате
    
    -- Статистика
    work_orders_count INTEGER DEFAULT 0, -- Количество закрытых заказ-нарядов
    work_orders_detail JSONB DEFAULT '[]'::jsonb, -- Детализация по каждому заказ-наряду
    
    -- Статус
    status VARCHAR(20) NOT NULL DEFAULT 'calculated' CHECK (status IN ('calculated', 'approved', 'paid', 'rejected')),
    
    -- Метаданные
    calculated_by INTEGER NOT NULL REFERENCES users(id),
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_by INTEGER REFERENCES users(id),
    approved_at TIMESTAMP,
    paid_by INTEGER REFERENCES users(id),
    paid_at TIMESTAMP,
    notes TEXT,
    
    -- Уникальность: один расчет на сотрудника за период
    UNIQUE(employee_id, period_start, period_end)
);

CREATE INDEX IF NOT EXISTS idx_payroll_logs_employee ON payroll_logs(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_logs_period ON payroll_logs(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_payroll_logs_status ON payroll_logs(status);
CREATE INDEX IF NOT EXISTS idx_payroll_logs_calculated ON payroll_logs(calculated_at);

-- ============================================
-- БЛОК 3: Детализация расчетов (по заказ-нарядам)
-- ============================================

-- Детализация заработка по каждому заказ-наряду (для прозрачности)
CREATE TABLE IF NOT EXISTS payroll_log_details (
    id SERIAL PRIMARY KEY,
    payroll_log_id INTEGER NOT NULL REFERENCES payroll_logs(id) ON DELETE CASCADE,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE RESTRICT,
    
    -- Работы
    services_earned DECIMAL(10, 2) DEFAULT 0, -- Заработок с работ
    services_detail JSONB DEFAULT '[]'::jsonb, -- Детализация: [{"service_name": "ТО-60", "cost": 8000, "commission": 3200}, ...]
    
    -- Запчасти
    parts_profit_earned DECIMAL(10, 2) DEFAULT 0, -- Заработок с запчастей (комиссия с маржи)
    parts_detail JSONB DEFAULT '[]'::jsonb, -- Детализация: [{"part_name": "Фильтр масляный", "retail": 1500, "cost": 1000, "profit": 500, "commission": 50}, ...]
    
    -- Нормо-часы
    standard_hours DECIMAL(6, 2) DEFAULT 0,
    standard_hours_payment DECIMAL(10, 2) DEFAULT 0,
    
    -- Итого по заказ-наряду
    total_earned DECIMAL(10, 2) NOT NULL DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payroll_details_log ON payroll_log_details(payroll_log_id);
CREATE INDEX IF NOT EXISTS idx_payroll_details_work_order ON payroll_log_details(work_order_id);

-- ============================================
-- БЛОК 4: Вычеты (авансы, штрафы, удержания)
-- ============================================

-- Таблица для учета вычетов (интегрируется с существующей payroll_adjustments или заменяет её)
CREATE TABLE IF NOT EXISTS payroll_deductions (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    deduction_type VARCHAR(50) NOT NULL CHECK (deduction_type IN ('advance', 'fine', 'tax', 'other')),
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    description TEXT NOT NULL,
    date DATE NOT NULL,
    period_start DATE NOT NULL, -- За какой период вычет
    period_end DATE NOT NULL,
    applied BOOLEAN NOT NULL DEFAULT FALSE, -- Применен ли в расчете
    applied_to_payroll_log_id INTEGER REFERENCES payroll_logs(id) ON DELETE SET NULL,
    added_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payroll_deductions_employee ON payroll_deductions(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_deductions_period ON payroll_deductions(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_payroll_deductions_applied ON payroll_deductions(applied);

COMMIT;

-- ============================================
-- ЗАМЕЧАНИЯ:
-- ============================================
-- 1. employee_payment_profiles - единый профиль оплаты для каждого сотрудника
-- 2. payroll_logs - полная история всех расчетов с детализацией
-- 3. payroll_log_details - детализация по каждому заказ-наряду
-- 4. payroll_deductions - вычеты (авансы, штрафы)
-- 5. Интеграция с существующими таблицами:
--    - work_orders (заказ-наряды)
--    - work_order_services (работы)
--    - work_order_parts (запчасти)
--    - inventory_items (для расчета маржи запчастей: retail_price - cost_price)
--    - mechanic_time_tracking (для учета фактических часов работы)
-- ============================================

