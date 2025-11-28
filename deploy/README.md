# 🚀 Деплой CRM Автосервис на VPS

## 📖 Документация

### Для начинающих:
- **[QUICK_START_VPS.md](../QUICK_START_VPS.md)** ⭐ - Быстрый старт (начните отсюда!)
- **[VPS_SETUP_GUIDE.md](./VPS_SETUP_GUIDE.md)** - Полное руководство по настройке VPS и переносу файлов

### Для опытных:
- **[INSTALLATION_GUIDE.md](./INSTALLATION_GUIDE.md)** - Детальное руководство по установке
- **[vps-install.sh](./vps-install.sh)** - Автоматический скрипт установки

---

## ⚡ Быстрый старт (кратко)

### 1. Выбор VPS
- **ОС**: Ubuntu 22.04 LTS (обязательно!)
- **Минимум**: 1 GB RAM, 1 CPU, 20 GB диск

### 2. Перенос файлов

**Windows:**
```powershell
# Создайте архив
Compress-Archive -Path * -DestinationPath project.zip -Exclude node_modules
# Загрузите
scp project.zip root@YOUR_IP:/root/
```

**macOS/Linux:**
```bash
tar -czf project.tar.gz --exclude='node_modules' .
scp project.tar.gz root@YOUR_IP:/root/
```

**На сервере:**
```bash
ssh root@YOUR_IP
cd /root
unzip project.zip -d /opt/crm-autoservice  # или tar -xzf project.tar.gz -C /opt/crm-autoservice
```

### 3. Установка

```bash
cd /opt/crm-autoservice
chmod +x deploy/vps-install.sh
sudo ./deploy/vps-install.sh
```

### 4. Настройка API ключа

```bash
nano /opt/crm-autoservice/.env.production
# Добавьте: VITE_GEMINI_API_KEY=your_key_here
sudo -u crm-app pm2 restart crm-autoservice
```

---

## 📁 Куда переносить файлы

**Директория на сервере:** `/opt/crm-autoservice`

Все файлы проекта должны быть в этой директории.

---

## 🔧 Полезные команды

```bash
# Статус приложения
sudo -u crm-app pm2 status

# Логи
sudo -u crm-app pm2 logs crm-autoservice

# Перезапуск
sudo -u crm-app pm2 restart crm-autoservice

# Остановка
sudo -u crm-app pm2 stop crm-autoservice

# Запуск (если используете ecosystem.config.cjs)
sudo -u crm-app pm2 start ecosystem.config.cjs
```

---

## 🆘 Решение проблем

### ❌ Ошибки при установке:

- **"EACCES: permission denied"** → [FIX_PERMISSIONS.md](./FIX_PERMISSIONS.md)
- **"File ecosystem.config.js malformated"** → [FIX_ECOSYSTEM.md](./FIX_ECOSYSTEM.md)

## 📚 Подробная документация

- **[QUICK_START_VPS.md](../QUICK_START_VPS.md)** - Пошаговая инструкция для начинающих
- **[VPS_SETUP_GUIDE.md](./VPS_SETUP_GUIDE.md)** - Как выбрать VPS, ОС и перенести файлы
- **[INSTALLATION_GUIDE.md](./INSTALLATION_GUIDE.md)** - Полное руководство по установке

