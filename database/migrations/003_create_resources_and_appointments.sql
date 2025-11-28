-- ============================================
-- МИГРАЦИЯ 003: Ресурсы (подъемники, посты) и обновление записей
-- ============================================

BEGIN;

-- Таблица ресурсов (подъемники, посты диагностики, инструменты)
CREATE TABLE IF NOT EXISTS resources (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL, -- "Подъемник 1", "Пост диагностики", "Мойка 2"
    type VARCHAR(50) NOT NULL CHECK (type IN ('lift', 'bay', 'tool', 'wash', 'other')),
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    location VARCHAR(255), -- Опционально: где находится
    capacity INTEGER DEFAULT 1, -- Сколько одновременно может обслуживать
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(type);
CREATE INDEX IF NOT EXISTS idx_resources_active ON resources(is_active);

-- Обновление таблицы appointments (если существует) или создание новой
-- Если таблица уже существует, используйте ALTER TABLE

-- Для новой таблицы appointments:
CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    client_name VARCHAR(255),
    client_phone VARCHAR(50),
    vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
    vehicle_info TEXT, -- Марка, модель, гос.номер
    
    -- Привязка к ресурсу
    resource_id INTEGER REFERENCES resources(id) ON DELETE SET NULL,
    employee_id INTEGER REFERENCES users(id) ON DELETE SET NULL, -- Назначенный мастер
    
    service_id INTEGER, -- Ссылка на услугу
    service_name VARCHAR(255) NOT NULL,
    
    -- Время записи
    scheduled_date DATE NOT NULL,
    scheduled_time TIME NOT NULL,
    duration_minutes INTEGER DEFAULT 60, -- Длительность в минутах
    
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
    
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP,
    cancelled_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(scheduled_date, scheduled_time);
CREATE INDEX IF NOT EXISTS idx_appointments_resource ON appointments(resource_id);
CREATE INDEX IF NOT EXISTS idx_appointments_employee ON appointments(employee_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(client_id);

-- Если таблица appointments уже существует, обновляем её:
-- ALTER TABLE appointments ADD COLUMN IF NOT EXISTS resource_id INTEGER REFERENCES resources(id);
-- ALTER TABLE appointments ADD COLUMN IF NOT EXISTS duration_minutes INTEGER DEFAULT 60;

COMMIT;

