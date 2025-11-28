-- ============================================
-- МИГРАЦИЯ: Создание таблиц для модуля расчета зарплаты
-- Версия: 001
-- Дата: 2025-01-XX
-- ============================================

-- Применяется для PostgreSQL
-- Для MySQL замените SERIAL на AUTO_INCREMENT и JSONB на JSON

BEGIN;

-- Таблица правил расчета зарплаты
CREATE TABLE IF NOT EXISTS employee_rate_rules (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    calculation_type VARCHAR(50) NOT NULL,
    fixed_salary_amount DECIMAL(10, 2) DEFAULT NULL,
    hourly_rate DECIMAL(10, 2) DEFAULT NULL,
    labor_percentage DECIMAL(5, 2) DEFAULT NULL,
    labor_service_categories JSONB DEFAULT NULL,
    parts_percentage DECIMAL(5, 2) DEFAULT NULL,
    priority INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    effective_from DATE NOT NULL,
    effective_to DATE DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_employee_rate_rules_employee_id ON employee_rate_rules(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_rate_rules_active ON employee_rate_rules(is_active, effective_from, effective_to);

-- Таблица учета рабочего времени
CREATE TABLE IF NOT EXISTS work_logs (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    break_duration INTEGER DEFAULT 0,
    total_hours DECIMAL(4, 2) NOT NULL,
    notes TEXT,
    work_order_id INTEGER DEFAULT NULL REFERENCES work_orders(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_work_logs_employee_date ON work_logs(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_work_logs_date ON work_logs(date);

-- Таблица бонусов и удержаний
CREATE TABLE IF NOT EXISTS payroll_adjustments (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    adjustment_type VARCHAR(20) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    description TEXT NOT NULL,
    date DATE NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    added_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payroll_adjustments_employee ON payroll_adjustments(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_adjustments_period ON payroll_adjustments(period_start, period_end);

-- Таблица расчетных ведомостей
CREATE TABLE IF NOT EXISTS payroll_calculations (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    fixed_salary DECIMAL(10, 2) DEFAULT 0,
    hourly_earnings DECIMAL(10, 2) DEFAULT 0,
    labor_percentage_earnings DECIMAL(10, 2) DEFAULT 0,
    parts_percentage_earnings DECIMAL(10, 2) DEFAULT 0,
    bonuses DECIMAL(10, 2) DEFAULT 0,
    deductions DECIMAL(10, 2) DEFAULT 0,
    gross_salary DECIMAL(10, 2) NOT NULL,
    net_salary DECIMAL(10, 2) NOT NULL,
    completed_orders_count INTEGER DEFAULT 0,
    total_labor_amount DECIMAL(10, 2) DEFAULT 0,
    total_parts_amount DECIMAL(10, 2) DEFAULT 0,
    total_hours_worked DECIMAL(6, 2) DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    calculated_by INTEGER NOT NULL REFERENCES users(id),
    approved_at TIMESTAMP DEFAULT NULL,
    approved_by INTEGER DEFAULT NULL REFERENCES users(id),
    paid_at TIMESTAMP DEFAULT NULL,
    UNIQUE(employee_id, period_start, period_end)
);

CREATE INDEX IF NOT EXISTS idx_payroll_calculations_employee ON payroll_calculations(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_calculations_period ON payroll_calculations(period_start, period_end);

-- Таблица детализации расчетов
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
    detail_type VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payroll_details_calculation ON payroll_calculation_details(calculation_id);

COMMIT;


