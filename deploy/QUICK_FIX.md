# ⚡ Быстрое исправление ошибки прав доступа

## ❌ Ошибка, которую вы получили:

```
npm error Error: EACCES: permission denied
npm error path /opt/crm-autoservice/node_modules/...
```

## ✅ Решение (3 команды):

Выполните на сервере:

```bash
# 1. Подключитесь к серверу (если еще не подключены)
ssh root@your-server-ip

# 2. Исправьте права доступа
chown -R crm-app:crm-app /opt/crm-autoservice
chmod -R 755 /opt/crm-autoservice

# 3. Переустановите зависимости
cd /opt/crm-autoservice
rm -rf node_modules
sudo -u crm-app npm install
sudo -u crm-app npm run build
```

## 🚀 После исправления:

```bash
# Запустите приложение
sudo -u crm-app pm2 start ecosystem.config.cjs
sudo -u crm-app pm2 save

# Проверьте статус
sudo -u crm-app pm2 status
```

## 📖 Подробная инструкция:

См. [FIX_PERMISSIONS.md](./FIX_PERMISSIONS.md) для детального объяснения и альтернативных решений.

---

**Готово!** ✅ Приложение должно работать.


