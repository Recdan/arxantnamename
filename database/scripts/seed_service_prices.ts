// ============================================
// TypeScript версия seed скрипта для Node.js
// Использование: npx ts-node database/scripts/seed_service_prices.ts
// ============================================

import * as fs from 'fs';
import * as path from 'path';

interface ServiceData {
    category: string;
    name: string;
    base_price: number;
}

interface ModelData {
    name: string;
    vehicle_type?: string;
}

interface BrandData {
    brand: string;
    is_premium: boolean;
    models: ModelData[];
}

/**
 * Чтение JSON файлов с данными
 */
function loadData(): { services: ServiceData[]; brandsModels: BrandData[] } {
    const servicesFile = path.join(__dirname, '../data/services_list.json');
    const brandsModelsFile = path.join(__dirname, '../data/vehicle_brands_models.json');
    
    const services = JSON.parse(fs.readFileSync(servicesFile, 'utf8')) as ServiceData[];
    const brandsModels = JSON.parse(fs.readFileSync(brandsModelsFile, 'utf8')) as BrandData[];
    
    return { services, brandsModels };
}

/**
 * Экранирование строки для SQL
 */
function escapeSql(str: string): string {
    return str.replace(/'/g, "''");
}

/**
 * Расчет финальной цены с учетом модификаторов
 */
function calculatePrice(
    basePrice: number,
    isPremiumBrand: boolean,
    vehicleType: string
): number {
    let price = basePrice;
    
    // Премиум марки дороже
    if (isPremiumBrand) {
        price = Math.round(price * 1.5);
    }
    
    // SUV дороже чем седаны
    if (vehicleType === 'suv') {
        price = Math.round(price * 1.2);
    }
    
    // Дополнительные модификаторы можно добавить здесь
    
    return price;
}

/**
 * Генерация SQL скрипта
 */
function generateSeedSQL(services: ServiceData[], brandsModels: BrandData[]): string {
    let sql = `-- ============================================
-- SEED СКРИПТ: Заполнение прайс-листа услуг по моделям
-- Сгенерировано автоматически
-- ============================================

BEGIN;

-- ============================================
-- ШАГ 1: Заполнение марок автомобилей
-- ============================================

`;

    // Вставка марок
    brandsModels.forEach(brandData => {
        const brandName = escapeSql(brandData.brand);
        sql += `INSERT INTO vehicle_brands (name, display_name, is_premium, is_active)
VALUES ('${brandName}', '${brandName}', ${brandData.is_premium}, TRUE)
ON CONFLICT (name) DO UPDATE SET 
    is_premium = EXCLUDED.is_premium, 
    updated_at = CURRENT_TIMESTAMP;

`;
    });

    sql += `
-- ============================================
-- ШАГ 2: Заполнение моделей автомобилей
-- ============================================

`;

    // Вставка моделей
    brandsModels.forEach(brandData => {
        const brandName = escapeSql(brandData.brand);
        brandData.models.forEach(modelData => {
            const modelName = escapeSql(modelData.name);
            const vehicleType = modelData.vehicle_type || 'sedan';
            sql += `INSERT INTO vehicle_models (brand_id, name, display_name, vehicle_type, is_active)
SELECT id, '${modelName}', '${modelName}', '${vehicleType}', TRUE
FROM vehicle_brands WHERE name = '${brandName}'
ON CONFLICT (brand_id, name) DO UPDATE SET 
    vehicle_type = EXCLUDED.vehicle_type, 
    updated_at = CURRENT_TIMESTAMP;

`;
        });
    });

    sql += `
-- ============================================
-- ШАГ 3: Заполнение услуг
-- ============================================

`;

    // Вставка услуг
    services.forEach(service => {
        const serviceName = escapeSql(service.name);
        const category = escapeSql(service.category);
        sql += `INSERT INTO services (name, category, base_price, is_active)
VALUES ('${serviceName}', '${category}', ${service.base_price}, TRUE)
ON CONFLICT DO NOTHING;

`;
    });

    sql += `
-- ============================================
-- ШАГ 4: Генерация цен для всех моделей
-- ============================================

`;

    let priceCount = 0;
    
    // Генерация цен для всех комбинаций
    services.forEach(service => {
        const serviceName = escapeSql(service.name);
        
        brandsModels.forEach(brandData => {
            const brandName = escapeSql(brandData.brand);
            
            brandData.models.forEach(modelData => {
                const modelName = escapeSql(modelData.name);
                const vehicleType = modelData.vehicle_type || 'sedan';
                
                // Расчет финальной цены
                const finalPrice = calculatePrice(
                    service.base_price,
                    brandData.is_premium,
                    vehicleType
                );
                
                priceCount++;
                
                // Вставка цены
                sql += `INSERT INTO service_prices (service_id, vehicle_model_id, price, is_active, valid_from)
SELECT s.id, vm.id, ${finalPrice}, TRUE, CURRENT_DATE
FROM services s
CROSS JOIN vehicle_models vm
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

-- Ожидаемый результат:
-- total_brands: ${brandsModels.length}
-- total_models: ${brandsModels.reduce((sum, b) => sum + b.models.length, 0)}
-- total_services: ${services.length}
-- total_prices: ~${priceCount} (services × models)

`;

    return sql;
}

/**
 * Главная функция
 */
function main() {
    console.log('📊 Загрузка данных...');
    const { services, brandsModels } = loadData();
    
    console.log(`✅ Загружено:`);
    console.log(`   - Услуг: ${services.length}`);
    console.log(`   - Марок: ${brandsModels.length}`);
    console.log(`   - Моделей: ${brandsModels.reduce((sum, b) => sum + b.models.length, 0)}`);
    
    console.log('\n🔧 Генерация SQL...');
    const sql = generateSeedSQL(services, brandsModels);
    
    // Сохраняем в файл
    const outputFile = path.join(__dirname, '../scripts/seed_service_prices_generated.sql');
    fs.writeFileSync(outputFile, sql, 'utf8');
    
    console.log(`✅ SQL сохранен в: ${outputFile}`);
    console.log('\n📝 Для применения выполните:');
    console.log(`   psql -U username -d database_name -f ${outputFile}`);
}

// Запуск
if (require.main === module) {
    main();
}

export { generateSeedSQL, calculatePrice, loadData };

