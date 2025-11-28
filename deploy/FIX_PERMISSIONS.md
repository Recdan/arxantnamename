# 🔧 Исправление ошибок прав доступа

## ❌ Ошибка: EACCES: permission denied

Если вы получили ошибку:
```
npm error Error: EACCES: permission denied
```

Это означает, что у пользователя `crm-app` нет прав на запись в директорию проекта.

## ✅ Решение

### Вариант 1: Быстрое исправление (рекомендуется)

Выполните на сервере:

```bash
# Подключитесь к серверу
ssh root@your-server-ip

# Установите правильные права
chown -R crm-app:crm-app /opt/crm-autoservice
chmod -R 755 /opt/crm-autoservice

# Если есть node_modules, удалите и переустановите
cd /opt/crm-autoservice
rm -rf node_modules
sudo -u crm-app npm install

# Перезапустите установку или соберите проект
sudo -u crm-app npm run build
sudo -u crm-app pm2 restart crm-autoservice
```

### Вариант 2: Полная переустановка

```bash
# 1. Остановите приложение
sudo -u crm-app pm2 stop crm-autoservice
sudo -u crm-app pm2 delete crm-autoservice

# 2. Удалите node_modules и dist
cd /opt/crm-autoservice
rm -rf node_modules dist

# 3. Установите правильные права
chown -R crm-app:crm-app /opt/crm-autoservice
chmod -R 755 /opt/crm-autoservice

# 4. Установите зависимости
sudo -u crm-app npm install

# 5. Соберите проект
sudo -u crm-app npm run build

# 6. Запустите приложение
sudo -u crm-app pm2 start ecosystem.config.cjs
sudo -u crm-app pm2 save
```

## 🔍 Проверка прав доступа

```bash
# Проверьте владельца директории
ls -la /opt/crm-autoservice

# Должно быть:
# drwxr-xr-x ... crm-app crm-app ... crm-autoservice

# Если видите root:root, исправьте:
chown -R crm-app:crm-app /opt/crm-autoservice
```

## 📝 Предотвращение проблемы

При переносе файлов на сервер убедитесь, что:

1. **Файлы копируются с правильными правами:**

```bash
# После копирования файлов установите права
chown -R crm-app:crm-app /opt/crm-autoservice
chmod -R 755 /opt/crm-autoservice
```

2. **Или копируйте от имени пользователя crm-app:**

```bash
# Создайте пользователя
useradd -m -s /bin/bash crm-app

# Копируйте файлы в домашнюю директорию пользователя
# Затем переместите в /opt с правильными правами
```

## 🆘 Если проблема не решается

1. Проверьте, что пользователь `crm-app` существует:
   ```bash
   id crm-app
   ```

2. Проверьте права на родительскую директорию:
   ```bash
   ls -la /opt/
   ```

3. Пересоздайте пользователя:
   ```bash
   userdel -r crm-app
   useradd -m -s /bin/bash crm-app
   chown -R crm-app:crm-app /opt/crm-autoservice
   ```

4. Проверьте логи:
   ```bash
   sudo -u crm-app pm2 logs crm-autoservice
   ```

---

**После исправления прав приложение должно работать!** ✅


