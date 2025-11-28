-- ============================================
-- МИГРАЦИЯ 012: Добавление пользовательских настроек и зарплатного модуля
-- Версия: 012 (Серверное хранение всех данных)
-- ============================================

BEGIN;

-- ============================================
-- ПОЛЬЗОВАТЕЛЬСКИЕ НАСТРОЙКИ
-- ============================================

-- Таблица для хранения пользовательских настроек (замена localStorage)
CREATE TABLE IF NOT EXISTS user_settings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key VARCHAR(100) NOT NULL, -- Ключ настройки (theme, activeView, companySettings, etc.)
    value JSONB NOT NULL, -- JSON значение настройки
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(user_id, key)
);

CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_user_settings_key ON user_settings(key);

-- Таблица для хранения пользовательских сессий (замена localStorage)
CREATE TABLE IF NOT EXISTS user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    user_agent TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_user_sessions_is_active ON user_sessions(is_active);

-- ============================================
-- ЗАРПЛАТНЫЙ МОДУЛЬ (СЕРВЕРНАЯ ВЕРСИЯ)
-- ============================================

-- Статусы периодов зарплаты
CREATE TYPE payroll_period_status AS ENUM ('DRAFT', 'CALCULATED', 'PAID', 'CLOSED');

-- Периоды расчета зарплаты
CREATE TABLE IF NOT EXISTS payroll_periods (
    id SERIAL PRIMARY KEY,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status payroll_period_status DEFAULT 'DRAFT',
    total_calculated DECIMAL(10,2) DEFAULT 0,
    total_paid DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payroll_periods_start_date ON payroll_periods(start_date);
CREATE INDEX IF NOT EXISTS idx_payroll_periods_end_date ON payroll_periods(end_date);
CREATE INDEX IF NOT EXISTS idx_payroll_periods_status ON payroll_periods(status);

-- Записи о зарплате сотрудников
CREATE TABLE IF NOT EXISTS payroll_entries (
    id SERIAL PRIMARY KEY,
    payroll_period_id INTEGER NOT NULL REFERENCES payroll_periods(id) ON DELETE CASCADE,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    base_salary_part DECIMAL(10,2) DEFAULT 0,
    sales_bonus DECIMAL(10,2) DEFAULT 0,
    service_bonus DECIMAL(10,2) DEFAULT 0,
    deductions DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) DEFAULT 0,
    is_paid BOOLEAN DEFAULT FALSE,
    payment_date TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(payroll_period_id, employee_id)
);

CREATE INDEX IF NOT EXISTS idx_payroll_entries_period_id ON payroll_entries(payroll_period_id);
CREATE INDEX IF NOT EXISTS idx_payroll_entries_employee_id ON payroll_entries(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_entries_is_paid ON payroll_entries(is_paid);

-- Связь записей зарплаты с заказ-нарядами
CREATE TABLE IF NOT EXISTS payroll_work_relations (
    id SERIAL PRIMARY KEY,
    payroll_entry_id INTEGER NOT NULL REFERENCES payroll_entries(id) ON DELETE CASCADE,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(payroll_entry_id, work_order_id)
);

CREATE INDEX IF NOT EXISTS idx_payroll_work_relations_entry_id ON payroll_work_relations(payroll_entry_id);
CREATE INDEX IF NOT EXISTS idx_payroll_work_relations_work_order_id ON payroll_work_relations(work_order_id);

-- Бонусы сотрудников
CREATE TABLE IF NOT EXISTS payroll_bonuses (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    reason TEXT NOT NULL,
    date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payroll_bonuses_employee_id ON payroll_bonuses(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_bonuses_date ON payroll_bonuses(date);

-- Удержания с зарплаты сотрудников
CREATE TABLE IF NOT EXISTS payroll_deductions (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    reason TEXT NOT NULL,
    date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payroll_deductions_employee_id ON payroll_deductions(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_deductions_date ON payroll_deductions(date);

-- ============================================
-- ОБНОВЛЕНИЕ ТРИГГЕРОВ ДЛЯ updated_at
-- ============================================

-- Триггер для user_settings
CREATE OR REPLACE FUNCTION update_user_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_user_settings_updated_at
    BEFORE UPDATE ON user_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_user_settings_updated_at();

-- Триггер для user_sessions
CREATE OR REPLACE FUNCTION update_user_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_user_sessions_updated_at
    BEFORE UPDATE ON user_sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_user_sessions_updated_at();

-- Триггер для payroll_periods
CREATE OR REPLACE FUNCTION update_payroll_periods_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_payroll_periods_updated_at
    BEFORE UPDATE ON payroll_periods
    FOR EACH ROW
    EXECUTE FUNCTION update_payroll_periods_updated_at();

-- Триггер для payroll_entries
CREATE OR REPLACE FUNCTION update_payroll_entries_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_payroll_entries_updated_at
    BEFORE UPDATE ON payroll_entries
    FOR EACH ROW
    EXECUTE FUNCTION update_payroll_entries_updated_at();

-- Триггер для payroll_bonuses
CREATE OR REPLACE FUNCTION update_payroll_bonuses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_payroll_bonuses_updated_at
    BEFORE UPDATE ON payroll_bonuses
    FOR EACH ROW
    EXECUTE FUNCTION update_payroll_bonuses_updated_at();

-- Триггер для payroll_deductions
CREATE OR REPLACE FUNCTION update_payroll_deductions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_payroll_deductions_updated_at
    BEFORE UPDATE ON payroll_deductions
    FOR EACH ROW
    EXECUTE FUNCTION update_payroll_deductions_updated_at();

COMMIT;
