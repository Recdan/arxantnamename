# ⚡ Быстрый старт: Установка на VPS

## 🎯 Что нужно сделать (пошагово)

### Шаг 1: Выбор VPS и ОС

1. **Выберите провайдера VPS:**
   - DigitalOcean, Hetzner, Vultr, Timeweb Cloud, Selectel
   - Минимум: 1 GB RAM, 1 CPU, 20 GB диск

2. **При создании VPS выберите:**
   - **ОС: Ubuntu 22.04 LTS** (или Ubuntu 24.04 LTS)
   - Тип: **Ubuntu Server** (не Desktop!)

3. **После создания получите:**
   - IP-адрес (например: `185.123.45.67`)
   - Root пароль

---

### Шаг 2: Подключение к серверу

#### На Windows:
1. Скачайте **PuTTY**: https://www.putty.org/
2. Запустите PuTTY
3. Введите IP-адрес вашего сервера
4. Нажмите "Open"
5. Введите логин: `root`
6. Введите пароль (при вводе пароль не виден - это нормально)

#### На macOS/Linux:
```bash
ssh root@185.123.45.67
```
(Замените `185.123.45.67` на ваш IP-адрес)

---

### Шаг 3: Перенос файлов на сервер

#### Вариант А: Через SCP (рекомендуется)

**На Windows (PowerShell):**
```powershell
# 1. Создайте архив проекта (исключая node_modules)
# В папке с проектом:
Compress-Archive -Path * -DestinationPath project.zip -Exclude node_modules

# 2. Загрузите на сервер
scp project.zip root@185.123.45.67:/root/

# 3. Подключитесь к серверу
ssh root@185.123.45.67

# 4. На сервере распакуйте
cd /root
unzip project.zip -d /opt/crm-autoservice
```

**На macOS/Linux:**
```bash
# 1. Создайте архив
cd ~/Downloads/архант-автосервис\ \(2\)
tar -czf project.tar.gz --exclude='node_modules' --exclude='.git' .

# 2. Загрузите на сервер
scp project.tar.gz root@185.123.45.67:/root/

# 3. Подключитесь к серверу
ssh root@185.123.45.67

# 4. На сервере распакуйте
cd /root
tar -xzf project.tar.gz -C /opt/crm-autoservice
```

#### Вариант Б: Через FileZilla (визуально)

1. Скачайте **FileZilla**: https://filezilla-project.org/
2. Откройте FileZilla
3. Введите:
   - **Хост**: `sftp://185.123.45.67`
   - **Пользователь**: `root`
   - **Пароль**: ваш пароль
   - **Порт**: `22`
4. Нажмите "Быстрое соединение"
5. Перетащите папку проекта в `/opt/crm-autoservice` на сервере

#### Вариант В: Через Git (если проект в репозитории)

```bash
# На сервере:
ssh root@185.123.45.67
apt-get install -y git
cd /opt
git clone https://github.com/your-username/your-repo.git crm-autoservice
```

---

### Шаг 4: Куда переносить файлы

**Директория на сервере:** `/opt/crm-autoservice`

Структура должна быть такой:
```
/opt/crm-autoservice/
├── App.tsx
├── index.html
├── package.json
├── deploy/
│   └── vps-install.sh
└── ... (все остальные файлы проекта)
```

**Важно:** Не переносите папку `node_modules` - она установится на сервере!

---

### Шаг 5: Установка приложения

```bash
# Подключитесь к серверу
ssh root@185.123.45.67

# Перейдите в директорию проекта
cd /opt/crm-autoservice

# Сделайте скрипт исполняемым
chmod +x deploy/vps-install.sh

# Запустите установку
sudo ./deploy/vps-install.sh
```

Скрипт автоматически установит всё необходимое!

---

### Шаг 6: Настройка API ключа

```bash
# Создайте файл с настройками
nano /opt/crm-autoservice/.env.production
```

Добавьте строку:
```
VITE_GEMINI_API_KEY=ваш_api_ключ_здесь
```

Сохраните: `Ctrl+O`, `Enter`, `Ctrl+X`

---

### Шаг 7: Перезапуск

```bash
sudo -u crm-app pm2 restart crm-autoservice
```

---

### Шаг 8: Проверка

Откройте в браузере: `http://185.123.45.67`

(Замените на ваш IP-адрес)

---

## 📋 Краткая шпаргалка команд

```bash
# Подключение к серверу
ssh root@YOUR_IP

# Проверка статуса приложения
sudo -u crm-app pm2 status

# Просмотр логов
sudo -u crm-app pm2 logs crm-autoservice

# Перезапуск приложения
sudo -u crm-app pm2 restart crm-autoservice

# Остановка приложения
sudo -u crm-app pm2 stop crm-autoservice
```

---

## 🆘 Если что-то пошло не так

### Не могу подключиться по SSH
- Проверьте правильность IP-адреса
- Проверьте, что порт 22 открыт
- Проверьте пароль

### Файлы не загружаются
- Убедитесь, что используете правильный IP
- Проверьте права доступа: `chmod 755 /opt/crm-autoservice`

### Приложение не запускается
- Проверьте логи: `sudo -u crm-app pm2 logs crm-autoservice`
- Проверьте API ключ в `.env.production`

---

## 📚 Подробная документация

Для более детальной информации см.:
- **`deploy/VPS_SETUP_GUIDE.md`** - Полное руководство
- **`deploy/INSTALLATION_GUIDE.md`** - Детальная установка

---

**Готово!** 🎉 Ваше приложение должно работать на VPS!

