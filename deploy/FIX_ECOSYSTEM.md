# 🔧 Исправление ошибки: File ecosystem.config.js malformated

## ❌ Ошибка, которую вы получили:

```
ReferenceError: module is not defined in ES module scope
This file is being treated as an ES module because it has a '.js' file extension 
and '/opt/crm-autoservice/package.json' contains "type": "module".
```

## 🔍 Причина:

В вашем `package.json` указано `"type": "module"`, что означает, что все `.js` файлы интерпретируются как ES модули. PM2 конфигурация использует CommonJS синтаксис (`module.exports`), поэтому нужно использовать расширение `.cjs`.

## ✅ Решение:

### Вариант 1: Быстрое исправление (если файл уже создан)

```bash
# 1. Подключитесь к серверу
ssh root@your-server-ip

# 2. Переименуйте файл
cd /opt/crm-autoservice
mv ecosystem.config.js ecosystem.config.cjs

# 3. Установите правильные права
chown crm-app:crm-app ecosystem.config.cjs

# 4. Остановите старое приложение
sudo -u crm-app pm2 delete crm-autoservice

# 5. Запустите с новым файлом
sudo -u crm-app pm2 start ecosystem.config.cjs
sudo -u crm-app pm2 save
```

### Вариант 2: Создать файл заново

```bash
# 1. Подключитесь к серверу
ssh root@your-server-ip

# 2. Удалите старый файл (если есть)
cd /opt/crm-autoservice
rm -f ecosystem.config.js

# 3. Создайте новый файл ecosystem.config.cjs
cat > ecosystem.config.cjs << 'EOF'
module.exports = {
  apps: [{
    name: 'crm-autoservice',
    script: 'node_modules/vite/bin/vite.js',
    args: 'preview --host 0.0.0.0 --port 3000',
    cwd: '/opt/crm-autoservice',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/var/log/crm-autoservice/error.log',
    out_file: '/var/log/crm-autoservice/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
};
EOF

# 4. Установите права
chown crm-app:crm-app ecosystem.config.cjs

# 5. Запустите приложение
sudo -u crm-app pm2 delete crm-autoservice 2>/dev/null || true
sudo -u crm-app pm2 start ecosystem.config.cjs
sudo -u crm-app pm2 save
```

## 🔍 Проверка:

```bash
# Проверьте статус
sudo -u crm-app pm2 status

# Проверьте логи
sudo -u crm-app pm2 logs crm-autoservice
```

## 📝 Почему .cjs?

- `.js` файлы в проекте с `"type": "module"` интерпретируются как ES модули
- PM2 конфигурация использует CommonJS (`module.exports`)
- Расширение `.cjs` явно указывает, что файл должен быть обработан как CommonJS

---

**После исправления приложение должно запуститься!** ✅

