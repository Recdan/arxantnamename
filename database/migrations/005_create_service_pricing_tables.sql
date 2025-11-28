-- ============================================
-- МИГРАЦИЯ 005: Прайс-лист услуг по моделям автомобилей
-- ============================================
-- 
-- Создает нормализованную структуру для управления ценами услуг
-- в зависимости от марки и модели автомобиля
-- ============================================

BEGIN;

-- ============================================
-- БЛОК 1: Нормализация марок и моделей
-- ============================================

-- Марки автомобилей (Brand/Make)
CREATE TABLE IF NOT EXISTS vehicle_brands (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE, -- "Toyota", "BMW", "Mercedes-Benz"
    display_name VARCHAR(100), -- Для отображения
    is_premium BOOLEAN NOT NULL DEFAULT FALSE, -- Премиум марка (BMW, Mercedes, etc.)
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vehicle_brands_name ON vehicle_brands(name);
CREATE INDEX IF NOT EXISTS idx_vehicle_brands_premium ON vehicle_brands(is_premium);

-- Модели автомобилей (Model)
CREATE TABLE IF NOT EXISTS vehicle_models (
    id SERIAL PRIMARY KEY,
    brand_id INTEGER NOT NULL REFERENCES vehicle_brands(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL, -- "Camry", "X5", "C-Class"
    display_name VARCHAR(100), -- Для отображения
    vehicle_type VARCHAR(50), -- 'sedan', 'suv', 'coupe', 'hatchback', 'wagon', 'pickup', 'van'
    year_from INTEGER, -- Год начала выпуска
    year_to INTEGER, -- Год окончания выпуска (NULL если до сих пор)
    generation VARCHAR(50), -- Поколение модели (опционально)
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(brand_id, name) -- Уникальность модели в рамках марки
);

CREATE INDEX IF NOT EXISTS idx_vehicle_models_brand ON vehicle_models(brand_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_models_name ON vehicle_models(name);
CREATE INDEX IF NOT EXISTS idx_vehicle_models_type ON vehicle_models(vehicle_type);
CREATE INDEX IF NOT EXISTS idx_vehicle_models_active ON vehicle_models(is_active);

-- Связь существующих vehicles с новой структурой (опционально, для миграции)
-- Можно добавить vehicle_model_id в vehicles для связи
-- ALTER TABLE vehicles ADD COLUMN vehicle_model_id INTEGER REFERENCES vehicle_models(id) ON DELETE SET NULL;

-- ============================================
-- БЛОК 2: Услуги (если таблица еще не существует)
-- ============================================

-- Проверяем, существует ли таблица services, если нет - создаем
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'services') THEN
        CREATE TABLE services (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            code VARCHAR(100), -- Код работы (например, "ТО-1")
            description TEXT,
            category VARCHAR(100) NOT NULL, -- 'ТО', 'Ремонт', 'Диагностика', etc.
            base_price DECIMAL(10,2) NOT NULL DEFAULT 0, -- Базовая цена (для справки)
            duration_minutes INTEGER DEFAULT 60, -- Типичная длительность услуги
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
        CREATE INDEX IF NOT EXISTS idx_services_active ON services(is_active);
    END IF;
END $$;

-- Обновляем существующую таблицу services, если нужно добавить поля
ALTER TABLE services 
    ADD COLUMN IF NOT EXISTS base_price DECIMAL(10,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS category VARCHAR(100) DEFAULT 'Ремонт',
    ADD COLUMN IF NOT EXISTS duration_minutes INTEGER DEFAULT 60,
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- ============================================
-- БЛОК 3: Цены на услуги по моделям
-- ============================================

-- Цены на услуги для конкретной модели автомобиля
CREATE TABLE IF NOT EXISTS service_prices (
    id SERIAL PRIMARY KEY,
    service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    vehicle_model_id INTEGER NOT NULL REFERENCES vehicle_models(id) ON DELETE CASCADE,
    price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    -- Дополнительные параметры ценообразования
    labor_cost DECIMAL(10,2) DEFAULT 0, -- Стоимость работ (опционально, для детализации)
    parts_cost DECIMAL(10,2) DEFAULT 0, -- Стоимость запчастей (опционально)
    -- Метаданные
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    valid_from DATE DEFAULT CURRENT_DATE, -- Дата начала действия цены
    valid_to DATE, -- Дата окончания (NULL если бессрочно)
    notes TEXT, -- Примечания
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- Уникальность: одна цена на услугу для модели
    UNIQUE(service_id, vehicle_model_id, valid_from)
);

CREATE INDEX IF NOT EXISTS idx_service_prices_service ON service_prices(service_id);
CREATE INDEX IF NOT EXISTS idx_service_prices_model ON service_prices(vehicle_model_id);
CREATE INDEX IF NOT EXISTS idx_service_prices_active ON service_prices(is_active);
CREATE INDEX IF NOT EXISTS idx_service_prices_valid ON service_prices(valid_from, valid_to);
CREATE INDEX IF NOT EXISTS idx_service_prices_composite ON service_prices(service_id, vehicle_model_id, is_active);

-- ============================================
-- БЛОК 4: Справочник категорий услуг (опционально, для удобства)
-- ============================================

CREATE TABLE IF NOT EXISTS service_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE, -- "ТО", "Ремонт двигателя", "Тормозная система"
    display_order INTEGER DEFAULT 0, -- Порядок отображения
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_service_categories_active ON service_categories(is_active);

-- Заполняем базовыми категориями
INSERT INTO service_categories (name, display_order, description) VALUES
    ('Техническое Обслуживание', 1, 'Регламентные работы и ТО'),
    ('Ремонт Двигателя', 2, 'Работы по ремонту ДВС'),
    ('Тормозная Система', 3, 'Тормоза и связанные компоненты'),
    ('Подвеска', 4, 'Амортизаторы, пружины, рычаги'),
    ('Трансмиссия', 5, 'Коробка передач, сцепление'),
    ('Электроника', 6, 'Электрика и электронные системы'),
    ('Кондиционер', 7, 'Система кондиционирования'),
    ('Шиномонтаж', 8, 'Работа с шинами и дисками'),
    ('Кузовной Ремонт', 9, 'Покраска и кузовные работы'),
    ('Диагностика', 10, 'Компьютерная и механическая диагностика')
ON CONFLICT (name) DO NOTHING;

COMMIT;

-- ============================================
-- ЗАМЕЧАНИЯ:
-- ============================================
-- 1. vehicle_brands и vehicle_models - нормализованная структура для гибкости
-- 2. services.base_price - базовая цена для справки (по умолчанию)
-- 3. service_prices - конкретные цены для каждой модели
-- 4. UNIQUE constraint на (service_id, vehicle_model_id, valid_from) позволяет
--    хранить историю изменения цен
-- 5. Для миграции существующих vehicles можно добавить vehicle_model_id
-- ============================================

