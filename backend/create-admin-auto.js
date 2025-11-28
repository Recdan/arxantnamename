/**
 * Скрипт для автоматического создания администратора
 * Используется в install.sh
 * Использует singleton PrismaClient из utils/prisma
 */

// Используем скомпилированный код из dist
const path = require('path');
const fs = require('fs');

// Проверяем, есть ли скомпилированный код
const distPath = path.join(__dirname, 'dist', 'utils', 'prisma.js');
let prisma, bcrypt;

if (fs.existsSync(distPath)) {
    // Используем скомпилированный код
    const prismaModule = require(distPath);
    prisma = prismaModule.prisma;
    bcrypt = require('bcryptjs');
} else {
    // Fallback: используем прямой PrismaClient (для случая, если dist еще не собран)
    const { PrismaClient } = require('@prisma/client');
    prisma = new PrismaClient();
    bcrypt = require('bcryptjs');
}

async function createAdmin(email, password, name) {
    try {
        // Нормализуем email
        email = email.trim().toLowerCase();
        
        // Проверяем, существует ли уже администратор с таким email
        const existing = await prisma.user.findUnique({
            where: { email: email }
        });
        
        if (existing) {
            // Если пользователь существует, обновляем его до администратора
            if (existing.role !== 'ADMIN') {
                await prisma.user.update({
                    where: { email: email },
                    data: { 
                        role: 'ADMIN',
                        isActive: true
                    }
                });
                console.log(JSON.stringify({
                    success: true,
                    email: email,
                    password: 'Пароль уже установлен',
                    name: existing.name,
                    message: 'Пользователь обновлен до администратора'
                }));
                return {
                    email: email,
                    password: 'Пароль уже установлен',
                    name: existing.name,
                    updated: true
                };
            } else {
                console.log(JSON.stringify({
                    success: true,
                    email: email,
                    password: 'Пароль уже установлен',
                    name: existing.name,
                    message: 'Администратор уже существует'
                }));
                return {
                    email: email,
                    password: 'Пароль уже установлен',
                    name: existing.name,
                    exists: true
                };
            }
        }
        
        // Хешируем пароль
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Создаем нового администратора
        const admin = await prisma.user.create({
            data: {
                name: name,
                email: email,
                password: hashedPassword,
                role: 'ADMIN',
                isActive: true
            }
        });
        
        console.log(JSON.stringify({
            success: true,
            email: admin.email,
            password: password,
            name: admin.name,
            message: 'Администратор создан успешно'
        }));
        
        return {
            email: admin.email,
            password: password,
            name: admin.name
        };
        
    } catch (error) {
        console.error(JSON.stringify({
            success: false,
            error: error.message || 'Неизвестная ошибка',
            code: error.code
        }));
        process.exit(1);
    } finally {
        // Не отключаем prisma, так как это singleton
        // await prisma.$disconnect();
    }
}

// Получаем параметры из командной строки или переменных окружения
const email = process.argv[2] || process.env.ADMIN_EMAIL;
const password = process.argv[3] || process.env.ADMIN_PASSWORD;
const name = process.argv[4] || process.env.ADMIN_NAME || 'Администратор';

if (!email || !password) {
    console.error(JSON.stringify({
        success: false,
        error: 'Email и пароль обязательны'
    }));
    process.exit(1);
}

createAdmin(email, password, name)
    .then(() => {
        process.exit(0);
    })
    .catch((error) => {
        console.error(JSON.stringify({
            success: false,
            error: error.message
        }));
        process.exit(1);
    });

