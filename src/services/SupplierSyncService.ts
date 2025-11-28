// ============================================
// SupplierSyncService — синхронизация товаров с API поставщика
// ============================================

import { logger } from './Logger';

export interface SupplierProduct {
    id: string;
    name: string;
    partNumber?: string;
    sku?: string;
    costPrice: number;
    sellingPrice?: number;
    quantity?: number;
    description?: string;
    category?: string;
    brand?: string;
    unit?: string;
}

export interface Supplier {
    id: number;
    apiEndpointUrl: string;
    apiKey?: string;
    apiSecret?: string;
}

export class SupplierSyncService {
    /**
     * Синхронизация товаров с API поставщика
     * @param supplier Поставщик с настройками API
     * @returns Список товаров от поставщика
     */
    static async syncProducts(supplier: Supplier): Promise<SupplierProduct[]> {
        try {
            if (!supplier.apiEndpointUrl) {
                throw new Error('API endpoint не указан для поставщика');
            }

            // Формируем URL для получения товаров
            const url = `${supplier.apiEndpointUrl}/products`;
            
            // Подготовка заголовков
            const headers: HeadersInit = {
                'Content-Type': 'application/json',
            };

            // Добавляем авторизацию, если есть ключи
            if (supplier.apiKey) {
                headers['X-API-Key'] = supplier.apiKey;
            }
            if (supplier.apiSecret) {
                headers['X-API-Secret'] = supplier.apiSecret;
            }

            // Выполняем запрос к API поставщика
            const response = await fetch(url, {
                method: 'GET',
                headers: headers,
            });

            if (!response.ok) {
                throw new Error(`Ошибка API поставщика: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            
            // Преобразуем ответ API в стандартный формат
            // Предполагаем, что API возвращает массив товаров
            if (Array.isArray(data)) {
                return data.map((item: any) => ({
                    id: item.id || item.product_id || String(Date.now() + Math.random()),
                    name: item.name || item.product_name || 'Без названия',
                    partNumber: item.part_number || item.article || item.sku,
                    sku: item.sku || item.part_number || item.article,
                    costPrice: parseFloat(item.cost_price || item.price || item.cost || 0),
                    sellingPrice: parseFloat(item.selling_price || item.retail_price || 0),
                    quantity: parseInt(item.quantity || item.stock || item.available || 0),
                    description: item.description || '',
                    category: item.category || item.category_name || '',
                    brand: item.brand || item.manufacturer || '',
                    unit: item.unit || 'шт.',
                }));
            }

            // Если API возвращает объект с товарами в поле products или items
            if (data.products && Array.isArray(data.products)) {
                return data.products.map((item: any) => ({
                    id: item.id || item.product_id || String(Date.now() + Math.random()),
                    name: item.name || item.product_name || 'Без названия',
                    partNumber: item.part_number || item.article || item.sku,
                    sku: item.sku || item.part_number || item.article,
                    costPrice: parseFloat(item.cost_price || item.price || item.cost || 0),
                    sellingPrice: parseFloat(item.selling_price || item.retail_price || 0),
                    quantity: parseInt(item.quantity || item.stock || item.available || 0),
                    description: item.description || '',
                    category: item.category || item.category_name || '',
                    brand: item.brand || item.manufacturer || '',
                    unit: item.unit || 'шт.',
                }));
            }

            if (data.items && Array.isArray(data.items)) {
                return data.items.map((item: any) => ({
                    id: item.id || item.product_id || String(Date.now() + Math.random()),
                    name: item.name || item.product_name || 'Без названия',
                    partNumber: item.part_number || item.article || item.sku,
                    sku: item.sku || item.part_number || item.article,
                    costPrice: parseFloat(item.cost_price || item.price || item.cost || 0),
                    sellingPrice: parseFloat(item.selling_price || item.retail_price || 0),
                    quantity: parseInt(item.quantity || item.stock || item.available || 0),
                    description: item.description || '',
                    category: item.category || item.category_name || '',
                    brand: item.brand || item.manufacturer || '',
                    unit: item.unit || 'шт.',
                }));
            }

            return [];
        } catch (error) {
            logger.error('Ошибка синхронизации с поставщиком:', error);
            throw error;
        }
    }

    /**
     * Поиск товаров по запросу
     */
    static async searchProducts(supplier: Supplier, query: string): Promise<SupplierProduct[]> {
        try {
            if (!supplier.apiEndpointUrl) {
                throw new Error('API endpoint не указан для поставщика');
            }

            const url = `${supplier.apiEndpointUrl}/products/search?q=${encodeURIComponent(query)}`;
            
            const headers: HeadersInit = {
                'Content-Type': 'application/json',
            };

            if (supplier.apiKey) {
                headers['X-API-Key'] = supplier.apiKey;
            }
            if (supplier.apiSecret) {
                headers['X-API-Secret'] = supplier.apiSecret;
            }

            const response = await fetch(url, {
                method: 'GET',
                headers: headers,
            });

            if (!response.ok) {
                throw new Error(`Ошибка поиска: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            
            // Аналогично syncProducts преобразуем ответ
            if (Array.isArray(data)) {
                return data.map((item: any) => ({
                    id: item.id || item.product_id || String(Date.now() + Math.random()),
                    name: item.name || item.product_name || 'Без названия',
                    partNumber: item.part_number || item.article || item.sku,
                    sku: item.sku || item.part_number || item.article,
                    costPrice: parseFloat(item.cost_price || item.price || item.cost || 0),
                    sellingPrice: parseFloat(item.selling_price || item.retail_price || 0),
                    quantity: parseInt(item.quantity || item.stock || item.available || 0),
                    description: item.description || '',
                    category: item.category || item.category_name || '',
                    brand: item.brand || item.manufacturer || '',
                    unit: item.unit || 'шт.',
                }));
            }

            return [];
        } catch (error) {
            logger.error('Ошибка поиска товаров:', error);
            throw error;
        }
    }
}

