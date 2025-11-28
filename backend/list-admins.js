/**
 * Скрипт для просмотра всех администраторов в системе
 * Использование: node list-admins.js
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function listAdmins() {
    try {
        console.log('\n=== Список администраторов ===\n');
        
        const admins = await prisma.user.findMany({
            where: {
                role: 'ADMIN'
            },
            select: {
                id: true,
                name: true,
                email: true,
                password: true,
                role: true,
                isActive: true,
                phone: true,
                position: true,
                createdAt: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        
        if (admins.length === 0) {
            console.log('❌ Администраторы не найдены в системе');
            console.log('\nСоздайте администратора командой:');
            console.log('  node create-admin.js\n');
        } else {
            console.log(`Найдено администраторов: ${admins.length}\n`);
            console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
            
            admins.forEach((admin, index) => {
                console.log(`\n${index + 1}. Администратор:`);
                console.log(`   ID:       ${admin.id}`);
                console.log(`   Имя:      ${admin.name}`);
                console.log(`   Email:    ${admin.email}`);
                console.log(`   Пароль:   ${admin.password}`);
                console.log(`   Роль:     ${admin.role}`);
                console.log(`   Активен:  ${admin.isActive ? 'Да' : 'Нет'}`);
                if (admin.phone) console.log(`   Телефон:  ${admin.phone}`);
                if (admin.position) console.log(`   Должность: ${admin.position}`);
                console.log(`   Создан:   ${admin.createdAt.toLocaleString('ru-RU')}`);
            });
            
            console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        }
        
    } catch (error) {
        console.error('❌ Ошибка при получении списка администраторов:', error.message);
        if (error.code === 'P2021') {
            console.error('\n⚠️  Таблица User не существует в базе данных!');
            console.error('Выполните миграции:');
            console.error('  cd /var/www/arxant-crm/backend');
            console.error('  npx prisma db push --accept-data-loss');
            console.error('  npx prisma generate\n');
        }
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

// Запуск
if (require.main === module) {
    listAdmins();
}

module.exports = { listAdmins };
