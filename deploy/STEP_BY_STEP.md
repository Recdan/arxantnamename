# 📋 Пошаговая инструкция: От VPS до работающего приложения

## 🎯 Шаг 1: Выбор и создание VPS

### Что выбрать:

```
┌─────────────────────────────────────────┐
│  VPS Провайдер (выберите один):        │
│  • DigitalOcean                         │
│  • Hetzner                             │
│  • Vultr                               │
│  • Timeweb Cloud (Россия)              │
│  • Selectel (Россия)                   │
└─────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│  При создании VPS выберите:             │
│  ✅ ОС: Ubuntu 22.04 LTS                │
│  ✅ Тип: Ubuntu Server (не Desktop!)    │
│  ✅ Конфигурация:                       │
│     - RAM: 1-2 GB                      │
│     - CPU: 1-2 ядра                    │
│     - Диск: 20 GB SSD                  │
└─────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│  После создания получите:               │
│  📍 IP-адрес: 185.123.45.67            │
│  🔑 Root пароль: ваш_пароль             │
└─────────────────────────────────────────┘
```

---

## 🔌 Шаг 2: Подключение к серверу

### Windows:

```
1. Скачайте PuTTY: https://www.putty.org/
2. Запустите PuTTY
3. Введите IP: 185.123.45.67
4. Порт: 22
5. Нажмите "Open"
6. Логин: root
7. Пароль: (введите, пароль не виден - это нормально)
```

### macOS/Linux:

```bash
ssh root@185.123.45.67
# Введите пароль
```

---

## 📦 Шаг 3: Перенос файлов

### Вариант 1: Через SCP (рекомендуется)

#### На вашем компьютере (Windows PowerShell):

```powershell
# 1. Перейдите в папку с проектом
cd "C:\Users\YourName\Downloads\архант-автосервис (2)"

# 2. Создайте ZIP архив (БЕЗ node_modules!)
Compress-Archive -Path * -DestinationPath project.zip -Exclude node_modules

# 3. Загрузите на сервер (замените IP!)
scp project.zip root@185.123.45.67:/root/
```

#### На вашем компьютере (macOS/Linux):

```bash
# 1. Перейдите в папку с проектом
cd ~/Downloads/архант-автосервис\ \(2\)

# 2. Создайте архив (БЕЗ node_modules!)
tar -czf project.tar.gz --exclude='node_modules' --exclude='.git' .

# 3. Загрузите на сервер (замените IP!)
scp project.tar.gz root@185.123.45.67:/root/
```

#### На сервере (после загрузки):

```bash
# Подключитесь к серверу
ssh root@185.123.45.67

# Создайте директорию для проекта
mkdir -p /opt/crm-autoservice

# Распакуйте архив
cd /root

# Для ZIP (Windows):
unzip project.zip -d /opt/crm-autoservice

# Для TAR.GZ (macOS/Linux):
tar -xzf project.tar.gz -C /opt/crm-autoservice

# Проверьте, что файлы на месте
ls -la /opt/crm-autoservice
```

### Вариант 2: Через FileZilla (визуально)

```
1. Скачайте FileZilla: https://filezilla-project.org/
2. Откройте FileZilla
3. Введите:
   Хост: sftp://185.123.45.67
   Пользователь: root
   Пароль: ваш_пароль
   Порт: 22
4. Нажмите "Быстрое соединение"
5. Слева: ваши локальные файлы
6. Справа: сервер (/opt/crm-autoservice)
7. Перетащите папку проекта справа
```

### Вариант 3: Через Git

```bash
# На сервере:
ssh root@185.123.45.67
apt-get install -y git
cd /opt
git clone https://github.com/your-username/your-repo.git crm-autoservice
```

---

## 📂 Шаг 4: Структура файлов на сервере

После переноса структура должна быть такой:

```
/opt/crm-autoservice/              ← ВСЕ файлы здесь!
├── App.tsx
├── index.html
├── index.tsx
├── package.json
├── vite.config.ts
├── tsconfig.json
├── deploy/
│   ├── vps-install.sh            ← Скрипт установки
│   └── ...
├── src/
│   └── ...
├── database/
│   └── ...
└── ... (все остальные файлы)
```

**Важно:** 
- ✅ Все файлы проекта должны быть в `/opt/crm-autoservice`
- ❌ НЕ переносите папку `node_modules` (установится на сервере)

---

## 🚀 Шаг 5: Установка приложения

```bash
# 1. Подключитесь к серверу
ssh root@185.123.45.67

# 2. Перейдите в директорию проекта
cd /opt/crm-autoservice

# 3. Проверьте, что файлы на месте
ls -la

# 4. Сделайте скрипт исполняемым
chmod +x deploy/vps-install.sh

# 5. Запустите установку
sudo ./deploy/vps-install.sh
```

Скрипт автоматически:
- ✅ Установит Node.js, Nginx, PM2
- ✅ Установит зависимости проекта
- ✅ Соберет проект
- ✅ Настроит Nginx
- ✅ Запустит приложение

**Время установки:** ~5-10 минут

---

## ⚙️ Шаг 6: Настройка API ключа

```bash
# Создайте файл с настройками
nano /opt/crm-autoservice/.env.production
```

В открывшемся редакторе добавьте:

```env
NODE_ENV=production
PORT=3000
HOST=0.0.0.0
VITE_GEMINI_API_KEY=ваш_реальный_api_ключ_здесь
```

**Как сохранить в nano:**
1. Нажмите `Ctrl+O` (сохранить)
2. Нажмите `Enter` (подтвердить имя файла)
3. Нажмите `Ctrl+X` (выйти)

---

## 🔄 Шаг 7: Перезапуск приложения

```bash
# Перезапустите приложение с новыми настройками
sudo -u crm-app pm2 restart crm-autoservice
```

---

## ✅ Шаг 8: Проверка работы

### 1. Проверьте статус:

```bash
sudo -u crm-app pm2 status
```

Должно показать:
```
┌─────┬──────────────────┬─────────┐
│ id  │ name             │ status  │
├─────┼──────────────────┼─────────┤
│ 0   │ crm-autoservice  │ online  │
└─────┴──────────────────┴─────────┘
```

### 2. Откройте в браузере:

```
http://185.123.45.67
```

(Замените на ваш IP-адрес)

Если видите интерфейс CRM - всё работает! 🎉

---

## 🆘 Частые проблемы и решения

### Проблема: "Permission denied" при загрузке файлов

**Решение:**
```bash
# На сервере проверьте права
ls -la /opt/crm-autoservice
# Если нужно, установите права
chmod 755 /opt/crm-autoservice
```

### Проблема: Файлы не найдены после переноса

**Решение:**
```bash
# Найдите файлы
find / -name "App.tsx" 2>/dev/null

# Если файлы в /root, переместите:
mv /root/project/* /opt/crm-autoservice/
```

### Проблема: Приложение не запускается

**Решение:**
```bash
# Проверьте логи
sudo -u crm-app pm2 logs crm-autoservice --lines 50

# Проверьте API ключ
cat /opt/crm-autoservice/.env.production

# Проверьте порт
netstat -tlnp | grep 3000
```

---

## 📝 Чек-лист установки

Отмечайте выполненные пункты:

- [ ] Выбран VPS провайдер
- [ ] Создан VPS с Ubuntu 22.04 LTS
- [ ] Получен IP-адрес и пароль
- [ ] Подключение по SSH работает
- [ ] Файлы проекта перенесены в `/opt/crm-autoservice`
- [ ] Запущен скрипт `deploy/vps-install.sh`
- [ ] Настроен `.env.production` с API ключом
- [ ] Приложение перезапущено
- [ ] Сайт открывается в браузере

---

## 🎓 Полезные команды для управления

```bash
# Статус приложения
sudo -u crm-app pm2 status

# Просмотр логов (последние 50 строк)
sudo -u crm-app pm2 logs crm-autoservice --lines 50

# Перезапуск приложения
sudo -u crm-app pm2 restart crm-autoservice

# Остановка приложения
sudo -u crm-app pm2 stop crm-autoservice

# Просмотр использования ресурсов
htop

# Просмотр места на диске
df -h
```

---

## 📚 Дополнительная документация

- **QUICK_START_VPS.md** - Быстрый старт
- **VPS_SETUP_GUIDE.md** - Подробное руководство по VPS
- **INSTALLATION_GUIDE.md** - Детальная установка

---

**Готово!** Ваше приложение должно работать на VPS! 🚀

