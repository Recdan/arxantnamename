#!/usr/bin/env node

/**
 * Скрипт заполнения базы данных услугами и ценами по моделям
 * 
 * Использование:
 * node database/scripts/seed_service_prices.js
 * 
 * Или с PostgreSQL напрямую:
 * psql -U username -d database_name -f database/scripts/seed_service_prices.sql
 */

const fs = require('fs');
const path = require('path');

// Пути к файлам данных
const SERVICES_FILE = path.join(__dirname, '../data/services_list.json');
const BRANDS_MODELS_FILE = path.join(__dirname, '../data/vehicle_brands_models.json');

// Читаем данные
const servicesData = JSON.parse(fs.readFileSync(SERVICES_FILE, 'utf8'));
const brandsModelsData = JSON.parse(fs.readFileSync(BRANDS_MODELS_FILE, 'utf8'));

/**
 * Генерация SQL для заполнения данных
 */
function generateSeedSQL() {
    let sql = `-- ============================================
-- SEED СКРИПТ: Заполнение прайс-листа услуг по моделям
-- ============================================

BEGIN;

-- ============================================
-- ШАГ 1: Заполнение марок автомобилей
-- ============================================

`;

    // Вставка марок
    brandsModelsData.forEach((brandData, index) => {
        const brandName = brandData.brand.replace(/'/g, "''"); // Экранирование одинарных кавычек
        sql += `INSERT INTO vehicle_brands (name, display_name, is_premium, is_active)
VALUES ('${brandName}', '${brandName}', ${brandData.is_premium}, TRUE)
ON CONFLICT (name) DO UPDATE SET is_premium = EXCLUDED.is_premium, updated_at = CURRENT_TIMESTAMP;

`;
    });

    sql += `
-- ============================================
-- ШАГ 2: Заполнение моделей автомобилей
-- ============================================

`;

    // Вставка моделей
    brandsModelsData.forEach(brandData => {
        const brandName = brandData.brand.replace(/'/g, "''");
        brandData.models.forEach(modelData => {
            const modelName = modelData.name.replace(/'/g, "''");
            const vehicleType = modelData.vehicle_type || 'sedan';
            sql += `INSERT INTO vehicle_models (brand_id, name, display_name, vehicle_type, is_active)
SELECT id, '${modelName}', '${modelName}', '${vehicleType}', TRUE
FROM vehicle_brands WHERE name = '${brandName}'
ON CONFLICT (brand_id, name) DO UPDATE SET vehicle_type = EXCLUDED.vehicle_type, updated_at = CURRENT_TIMESTAMP;

`;
        });
    });

    sql += `
-- ============================================
-- ШАГ 3: Заполнение категорий услуг (если еще не заполнены)
-- ============================================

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

-- ============================================
-- ШАГ 4: Заполнение услуг
-- ============================================

`;

    // Вставка услуг
    servicesData.forEach((service, index) => {
        const serviceName = service.name.replace(/'/g, "''");
        const category = service.category.replace(/'/g, "''");
        const basePrice = service.base_price;
        
        sql += `INSERT INTO services (name, category, base_price, is_active)
VALUES ('${serviceName}', '${category}', ${basePrice}, TRUE)
ON CONFLICT DO NOTHING;

`;
    });

    sql += `
-- ============================================
-- ШАГ 5: Генерация цен для всех моделей
-- ============================================
-- Для каждой комбинации услуга-модель создается цена
-- с учетом премиум-статуса марки и типа автомобиля

`;

    // Генерация цен для всех комбинаций
    servicesData.forEach(service => {
        const serviceName = service.name.replace(/'/g, "''");
        const basePrice = service.base_price;
        
        brandsModelsData.forEach(brandData => {
            const brandName = brandData.brand.replace(/'/g, "''");
            const isPremium = brandData.is_premium;
            
            brandData.models.forEach(modelData => {
                const modelName = modelData.name.replace(/'/g, "''");
                const vehicleType = modelData.vehicle_type || 'sedan';
                
                // Расчет цены с модификаторами
                let finalPrice = basePrice;
                
                // Премиум марки дороже
                if (isPremium) {
                    finalPrice = Math.round(finalPrice * 1.5);
                }
                
                // SUV дороже чем седаны
                if (vehicleType === 'suv') {
                    finalPrice = Math.round(finalPrice * 1.2);
                }
                
                // Логирование для отладки (можно убрать)
                sql += `-- ${brandName} ${modelName}: ${basePrice} -> ${finalPrice} (премиум: ${isPremium}, тип: ${vehicleType})

`;
                
                // Вставка цены
                sql += `INSERT INTO service_prices (service_id, vehicle_model_id, price, is_active)
SELECT s.id, vm.id, ${finalPrice}, TRUE
FROM services s, vehicle_models vm
INNER JOIN vehicle_brands vb ON vm.brand_id = vb.id
WHERE s.name = '${serviceName}' 
  AND vb.name = '${brandName}' 
  AND vm.name = '${modelName}'
ON CONFLICT (service_id, vehicle_model_id, valid_from) 
DO UPDATE SET price = EXCLUDED.price, updated_at = CURRENT_TIMESTAMP;

`;
            });
        });
    });

    sql += `
COMMIT;

-- ============================================
-- ПРОВЕРКА РЕЗУЛЬТАТОВ
-- ============================================

SELECT 
    (SELECT COUNT(*) FROM vehicle_brands) as total_brands,
    (SELECT COUNT(*) FROM vehicle_models) as total_models,
    (SELECT COUNT(*) FROM services) as total_services,
    (SELECT COUNT(*) FROM service_prices) as total_prices;

`;

    return sql;
}

// Если скрипт запущен напрямую
if (require.main === module) {
    const sql = generateSeedSQL();
    
    // Выводим SQL в консоль
    console.log(sql);
    
    // Опционально: сохраняем в файл
    const outputFile = path.join(__dirname, '../scripts/seed_service_prices_generated.sql');
    fs.writeFileSync(outputFile, sql, 'utf8');
    console.error(`\n✅ SQL сохранен в: ${outputFile}`);
}

module.exports = { generateSeedSQL };

