# ⚡ Быстрое исправление: ecosystem.config.js malformated

## ❌ Ошибка:

```
ReferenceError: module is not defined in ES module scope
File ecosystem.config.js malformated
```

## ✅ Решение (2 команды):

```bash
# 1. Переименуйте файл
cd /opt/crm-autoservice
mv ecosystem.config.js ecosystem.config.cjs
chown crm-app:crm-app ecosystem.config.cjs

# 2. Перезапустите приложение
sudo -u crm-app pm2 delete crm-autoservice
sudo -u crm-app pm2 start ecosystem.config.cjs
sudo -u crm-app pm2 save
```

## 🔍 Проверка:

```bash
sudo -u crm-app pm2 status
```

---

**Готово!** ✅

**Подробности:** [FIX_ECOSYSTEM.md](./FIX_ECOSYSTEM.md)

