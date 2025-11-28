-- ============================================
-- МОДЕЛИ БАЗЫ ДАННЫХ ДЛЯ МОДУЛЯ ЗАРПЛАТЫ
-- SQL Схема для PostgreSQL / MySQL
-- ============================================

-- ============================================
-- 1. Таблица правил расчета зарплаты сотрудников
-- ============================================
CREATE TABLE employee_rate_rules (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    calculation_type VARCHAR(50) NOT NULL CHECK (calculation_type IN (
        'fixed_salary', 'hourly_rate', 'percentage_labor', 'percentage_parts', 'bonus', 'deduction'
    )),
    
    -- Поля для fixed_salary
    fixed_salary_amount DECIMAL(10, 2) DEFAULT NULL,
    
    -- Поля для hourly_rate
    hourly_rate DECIMAL(10, 2) DEFAULT NULL,
    
    -- Поля для percentage_labor
    labor_percentage DECIMAL(5, 2) DEFAULT NULL,
    labor_service_categories JSONB DEFAULT NULL, -- Массив категорий услуг
    
    -- Поля для percentage_parts
    parts_percentage DECIMAL(5, 2) DEFAULT NULL,
    
    -- Приоритет и статус
    priority INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    
    -- Период действия
    effective_from DATE NOT NULL,
    effective_to DATE DEFAULT NULL,
    
    -- Метаданные
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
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

CREATE INDEX idx_employee_rate_rules_employee_id ON employee_rate_rules(employee_id);
CREATE INDEX idx_employee_rate_rules_active ON employee_rate_rules(is_active, effective_from, effective_to);

-- ============================================
-- 2. Таблица учета рабочего времени
-- ============================================
CREATE TABLE work_logs (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    break_duration INTEGER DEFAULT 0, -- в минутах
    total_hours DECIMAL(4, 2) NOT NULL, -- автоматически рассчитывается
    notes TEXT,
    
    -- Связь с заказ-нарядом (если есть)
    work_order_id INTEGER DEFAULT NULL REFERENCES work_orders(id) ON DELETE SET NULL,
    
    -- Метаданные
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_work_log_time CHECK (end_time > start_time),
    CONSTRAINT check_work_log_hours CHECK (total_hours >= 0 AND total_hours <= 24)
);

CREATE INDEX idx_work_logs_employee_date ON work_logs(employee_id, date);
CREATE INDEX idx_work_logs_date ON work_logs(date);
CREATE INDEX idx_work_logs_work_order ON work_logs(work_order_id);

-- ============================================
-- 3. Таблица бонусов и удержаний
-- ============================================
CREATE TABLE payroll_adjustments (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    adjustment_type VARCHAR(20) NOT NULL CHECK (adjustment_type IN ('bonus', 'deduction')),
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    description TEXT NOT NULL,
    date DATE NOT NULL,
    period_start DATE NOT NULL, -- Период расчета, к которому относится
    period_end DATE NOT NULL,
    
    -- Кто добавил
    added_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_adjustment_period CHECK (period_end >= period_start)
);

CREATE INDEX idx_payroll_adjustments_employee ON payroll_adjustments(employee_id);
CREATE INDEX idx_payroll_adjustments_period ON payroll_adjustments(period_start, period_end);

-- ============================================
-- 4. Таблица расчетных ведомостей
-- ============================================
CREATE TABLE payroll_calculations (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    -- Компоненты зарплаты
    fixed_salary DECIMAL(10, 2) DEFAULT 0,
    hourly_earnings DECIMAL(10, 2) DEFAULT 0,
    labor_percentage_earnings DECIMAL(10, 2) DEFAULT 0,
    parts_percentage_earnings DECIMAL(10, 2) DEFAULT 0,
    
    -- Бонусы и удержания
    bonuses DECIMAL(10, 2) DEFAULT 0,
    deductions DECIMAL(10, 2) DEFAULT 0,
    
    -- Итого
    gross_salary DECIMAL(10, 2) NOT NULL, -- До удержаний
    net_salary DECIMAL(10, 2) NOT NULL, -- После всех расчетов
    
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
    approved_at TIMESTAMP DEFAULT NULL,
    approved_by INTEGER DEFAULT NULL REFERENCES users(id),
    paid_at TIMESTAMP DEFAULT NULL,
    
    CONSTRAINT check_payroll_period CHECK (period_end >= period_start),
    CONSTRAINT check_payroll_amounts CHECK (gross_salary >= 0 AND net_salary >= 0),
    UNIQUE(employee_id, period_start, period_end) -- Один расчет на период
);

CREATE INDEX idx_payroll_calculations_employee ON payroll_calculations(employee_id);
CREATE INDEX idx_payroll_calculations_period ON payroll_calculations(period_start, period_end);
CREATE INDEX idx_payroll_calculations_status ON payroll_calculations(status);

-- ============================================
-- 5. Таблица детализации расчетов (для хранения полной информации)
-- ============================================
CREATE TABLE payroll_calculation_details (
    id SERIAL PRIMARY KEY,
    calculation_id INTEGER NOT NULL REFERENCES payroll_calculations(id) ON DELETE CASCADE,
    
    -- Детализация по заказ-нарядам для работ
    order_id INTEGER REFERENCES work_orders(id) ON DELETE SET NULL,
    labor_amount DECIMAL(10, 2),
    labor_percentage DECIMAL(5, 2),
    labor_earnings DECIMAL(10, 2),
    
    -- Детализация по заказ-нарядам для запчастей
    parts_amount DECIMAL(10, 2),
    parts_percentage DECIMAL(5, 2),
    parts_earnings DECIMAL(10, 2),
    
    -- Тип записи
    detail_type VARCHAR(50) NOT NULL, -- 'labor', 'parts', 'adjustment'
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payroll_details_calculation ON payroll_calculation_details(calculation_id);
CREATE INDEX idx_payroll_details_order ON payroll_calculation_details(order_id);


