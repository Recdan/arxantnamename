# 🚀 Деплой CRM Автосервис - Краткая инструкция

## 🎯 Начните отсюда!

**Для новичков:** Откройте **[НАЧНИ_ОТСЮДА.md](./НАЧНИ_ОТСЮДА.md)** - там вы найдете навигацию по всем инструкциям!

## ✅ Проверка данных завершена

Все связи между сущностями проверены и документированы. См. `docs/DATA_INTEGRITY_CHECK.md` для подробностей.

## 📦 Установка на VPS

### ⚡ Быстрый ответ на главные вопросы:

**Какую систему поставить?** → **Ubuntu 22.04 LTS** (Ubuntu Server)

**Куда переносить файлы?** → `/opt/crm-autoservice`

**Как перенести файлы?** → См. [deploy/STEP_BY_STEP.md](./deploy/STEP_BY_STEP.md)

### Быстрый старт:

```bash
# 1. Подключитесь к серверу
ssh root@your-server-ip

# 2. Перенесите файлы (см. инструкции ниже)
# 3. Запустите установку
cd /opt/crm-autoservice && chmod +x deploy/vps-install.sh && sudo ./deploy/vps-install.sh
```

### После установки:

1. Настройте API ключ:
   ```bash
   nano /opt/crm-autoservice/.env.production
   # Добавьте: VITE_GEMINI_API_KEY=your_key_here
   ```

2. Перезапустите приложение:
   ```bash
   sudo -u crm-app pm2 restart crm-autoservice
   ```

## 📚 Вся документация

### Для начинающих:
- **[НАЧНИ_ОТСЮДА.md](./НАЧНИ_ОТСЮДА.md)** ⭐ - Навигация по всем инструкциям
- **[QUICK_START_VPS.md](./QUICK_START_VPS.md)** - Быстрый старт для новичков
- **[deploy/STEP_BY_STEP.md](./deploy/STEP_BY_STEP.md)** - Пошаговая инструкция с визуализацией

### Для всех:
- **[deploy/VPS_SETUP_GUIDE.md](./deploy/VPS_SETUP_GUIDE.md)** - Выбор VPS, ОС, перенос файлов
- **[deploy/INSTALLATION_GUIDE.md](./deploy/INSTALLATION_GUIDE.md)** - Полное техническое руководство
- **[deploy/README.md](./deploy/README.md)** - Краткая справка

### Техническая документация:
- **[docs/DATA_INTEGRITY_CHECK.md](./docs/DATA_INTEGRITY_CHECK.md)** - Проверка целостности данных
- **[docs/DEPLOYMENT_SUMMARY.md](./docs/DEPLOYMENT_SUMMARY.md)** - Сводка по проверке и деплою

## 🔧 Полезные команды

```bash
# Статус
sudo -u crm-app pm2 status

# Логи
sudo -u crm-app pm2 logs crm-autoservice

# Перезапуск
sudo -u crm-app pm2 restart crm-autoservice
```

## 📋 Что было сделано

✅ Проверены все связи между данными  
✅ Созданы миграции для отсутствующих таблиц  
✅ Создан автоматический скрипт установки  
✅ Создана подробная документация  
✅ Настроена конфигурация Nginx и PM2  

---

**Готово к использованию!** 🎉

