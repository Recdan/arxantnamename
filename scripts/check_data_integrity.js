#!/usr/bin/env node
/**
 * Скрипт проверки целостности данных и связей
 * Проверяет все связи между сущностями в localStorage
 */

const fs = require('fs');
const path = require('path');

// Цвета для консоли
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

// Структура связей между сущностями
const relationships = {
    workOrders: {
        clientId: { table: 'users', field: 'id', required: true },
        vehicleId: { table: 'vehicles', field: 'id', required: true },
        employeeId: { table: 'users', field: 'id', required: false },
        managerId: { table: 'users', field: 'id', required: false },
        services: { table: 'services', field: 'id', required: false, array: true },
        parts: { table: 'inventory', field: 'id', required: false, array: true },
    },
    vehicles: {
        ownerId: { table: 'users', field: 'id', required: true },
    },
    invoices: {
        clientId: { table: 'users', field: 'id', required: true },
        workOrderId: { table: 'workOrders', field: 'id', required: false },
    },
    carWashOrders: {
        clientId: { table: 'users', field: 'id', required: false },
        vehicleId: { table: 'vehicles', field: 'id', required: false },
        employeeId: { table: 'users', field: 'id', required: false },
        managerId: { table: 'users', field: 'id', required: false },
    },
    calculations: {
        clientId: { table: 'users', field: 'id', required: false },
    },
    notifications: {
        relatedId: { table: 'dynamic', field: 'id', required: false }, // Может быть application, work_order, inventory_item
    },
};

// Функция загрузки данных из localStorage (симуляция)
function loadData() {
    // В реальности нужно читать из браузера, но для проверки используем мок-данные
    return {
        users: [],
        vehicles: [],
        workOrders: [],
        inventory: [],
        services: [],
        invoices: [],
        carWashOrders: [],
        calculations: [],
        notifications: [],
    };
}

// Проверка существования записи
function checkReference(data, table, id, field = 'id') {
    if (!id) return { exists: false, error: 'ID is null or undefined' };
    
    const tableData = data[table] || [];
    const exists = tableData.some(item => item[field] === id);
    
    return {
        exists,
        error: exists ? null : `Reference not found: ${table}.${field} = ${id}`,
    };
}

// Проверка связей для одной сущности
function checkEntityRelationships(entity, entityType, data, relationships) {
    const errors = [];
    const warnings = [];
    
    const entityRelations = relationships[entityType];
    if (!entityRelations) return { errors, warnings };
    
    for (const [field, relation] of Object.entries(entityRelations)) {
        const value = entity[field];
        
        if (relation.array) {
            // Массив связей
            if (Array.isArray(value)) {
                value.forEach((item, index) => {
                    const itemId = typeof item === 'object' ? item.id : item;
                    const check = checkReference(data, relation.table, itemId, relation.field);
                    if (!check.exists) {
                        errors.push(`${entityType}[${entity.id}].${field}[${index}]: ${check.error}`);
                    }
                });
            }
        } else {
            // Одиночная связь
            if (value !== null && value !== undefined) {
                const check = checkReference(data, relation.table, value, relation.field);
                if (!check.exists) {
                    if (relation.required) {
                        errors.push(`${entityType}[${entity.id}].${field}: ${check.error} (REQUIRED)`);
                    } else {
                        warnings.push(`${entityType}[${entity.id}].${field}: ${check.error} (OPTIONAL)`);
                    }
                }
            } else if (relation.required) {
                errors.push(`${entityType}[${entity.id}].${field}: Required field is missing`);
            }
        }
    }
    
    return { errors, warnings };
}

// Основная функция проверки
function checkDataIntegrity(data) {
    log('\n=== ПРОВЕРКА ЦЕЛОСТНОСТИ ДАННЫХ ===\n', 'cyan');
    
    const allErrors = [];
    const allWarnings = [];
    
    // Проверка каждой таблицы
    for (const [tableName, entities] of Object.entries(data)) {
        if (!Array.isArray(entities)) continue;
        
        log(`\nПроверка таблицы: ${tableName}`, 'blue');
        log(`  Записей: ${entities.length}`, 'blue');
        
        const tableRelations = relationships[tableName];
        if (!tableRelations) {
            log(`  ⚠ Нет правил связей для ${tableName}`, 'yellow');
            continue;
        }
        
        entities.forEach((entity) => {
            const { errors, warnings } = checkEntityRelationships(
                entity,
                tableName,
                data,
                relationships
            );
            
            allErrors.push(...errors);
            allWarnings.push(...warnings);
        });
    }
    
    // Вывод результатов
    log('\n=== РЕЗУЛЬТАТЫ ПРОВЕРКИ ===\n', 'cyan');
    
    if (allErrors.length === 0 && allWarnings.length === 0) {
        log('✓ Все связи корректны!', 'green');
        return true;
    }
    
    if (allErrors.length > 0) {
        log(`\n✗ КРИТИЧЕСКИЕ ОШИБКИ (${allErrors.length}):`, 'red');
        allErrors.forEach((error, index) => {
            log(`  ${index + 1}. ${error}`, 'red');
        });
    }
    
    if (allWarnings.length > 0) {
        log(`\n⚠ ПРЕДУПРЕЖДЕНИЯ (${allWarnings.length}):`, 'yellow');
        allWarnings.forEach((warning, index) => {
            log(`  ${index + 1}. ${warning}`, 'yellow');
        });
    }
    
    return allErrors.length === 0;
}

// Проверка уникальности ключей
function checkUniqueness(data) {
    log('\n=== ПРОВЕРКА УНИКАЛЬНОСТИ ===\n', 'cyan');
    
    const uniquenessRules = {
        users: ['email'],
        vehicles: ['vin'],
        workOrders: ['orderNumber'],
        inventory: ['sku'],
    };
    
    const errors = [];
    
    for (const [table, fields] of Object.entries(uniquenessRules)) {
        const entities = data[table] || [];
        
        for (const field of fields) {
            const values = new Map();
            
            entities.forEach((entity, index) => {
                const value = entity[field];
                if (value !== null && value !== undefined) {
                    if (values.has(value)) {
                        errors.push(`${table}[${index}].${field} = "${value}" дублируется с ${table}[${values.get(value)}]`);
                    } else {
                        values.set(value, index);
                    }
                }
            });
        }
    }
    
    if (errors.length > 0) {
        log('✗ Найдены дубликаты:', 'red');
        errors.forEach((error) => log(`  - ${error}`, 'red'));
        return false;
    } else {
        log('✓ Все уникальные поля корректны', 'green');
        return true;
    }
}

// Главная функция
function main() {
    log('🔍 Запуск проверки целостности данных...\n', 'cyan');
    
    const data = loadData();
    
    const integrityOk = checkDataIntegrity(data);
    const uniquenessOk = checkUniqueness(data);
    
    log('\n=== ИТОГОВЫЙ РЕЗУЛЬТАТ ===\n', 'cyan');
    
    if (integrityOk && uniquenessOk) {
        log('✓ Все проверки пройдены успешно!', 'green');
        process.exit(0);
    } else {
        log('✗ Обнаружены проблемы в данных', 'red');
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { checkDataIntegrity, checkUniqueness };

