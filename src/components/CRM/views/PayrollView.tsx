import React from 'react';
import { type User, type WorkOrder, type Service, type InventoryItem } from '../../../types';
import { PayrollModule } from '../../PayrollModule';

type PayrollViewProps = {
    users: User[];
    workOrders: WorkOrder[];
    services: Service[];
    inventory: InventoryItem[];
};

export const PayrollView: React.FC<PayrollViewProps> = ({ users, workOrders, services, inventory }) => {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Зарплаты и начисления</h2>
                <p className="text-slate-500 dark:text-slate-400">
                    Настройки сотрудников, расчёт периодов, бонусы и удержания
                </p>
            </div>
            <PayrollModule users={users} workOrders={workOrders} services={services} inventory={inventory} />
        </div>
    );
};

