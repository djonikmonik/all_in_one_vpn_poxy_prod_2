# Deployment Guide / Руководство по развёртыванию

---

## English

### Prerequisites
- Docker ≥ 24 with Compose plugin (`docker compose version`)
- Python 3.11+
- At least one `.ovpn` file placed in `config/`
- VPN credentials file at `secrets/vpn_auth.txt` (format: `username\npassword`)

### 1. Clone and enter the directory
```bash
git clone <repo-url>
cd all_in_one_vpn_proxy
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your real secrets
nano .env
```

### 3. Add VPN configs
Place your `.ovpn` files in `config/`:
```bash
ls config/
# Albania.ovpn  Miami.ovpn  ...
```

### 4. Add VPN credentials
```bash
echo "your_vpn_user" > secrets/vpn_auth.txt
echo "your_vpn_password" >> secrets/vpn_auth.txt
chmod 600 secrets/vpn_auth.txt
```

### 5. Run the provisioner
```bash
cd tools
pip install -r requirements.txt
python provisioner.py --ovpn-dir ../config --out-dir ..
cd ..
```
This generates:
- `compose/docker-compose.generated.yml`
- `haproxy/haproxy.generated.cfg`
- `database/populate_servers.sql`

### 6. Start the VPN stack
```bash
docker compose -f compose/docker-compose.generated.yml up -d
```

### 7. Start the admin stack
```bash
docker compose -f compose/docker-compose.admin.yml up -d
```

### 8. Start the main stack
```bash
docker compose up -d
```

### 9. Run health checks
```bash
chmod +x tools/healthcheck.sh
./tools/healthcheck.sh
```

### 10. Access services
| Service | URL |
|---------|-----|
| Backend API | http://localhost:8000 |
| Admin API | http://localhost:8001 |
| Admin UI | http://localhost:3000 |
| HTTP Proxy | localhost:8888 |
| Shadowsocks | localhost:8388 |
| HAProxy Stats | http://localhost:9000/stats |

### Updating VPN servers
After adding new `.ovpn` files:
```bash
python tools/provisioner.py --ovpn-dir config --out-dir .
docker compose -f compose/docker-compose.generated.yml up -d
```
Or click **Re-provision** in the Admin UI → Servers page.

### Building the browser extension
```bash
cd extension
npm install
npm run build
# Load dist/ as unpacked extension in Chrome
```

### Building the desktop app
```bash
cd desktop
npm install
npm run tauri build
# Installer is in src-tauri/target/release/bundle/
```

---

## Русский

### Предварительные требования
- Docker ≥ 24 с плагином Compose (`docker compose version`)
- Python 3.11+
- Хотя бы один `.ovpn` файл в директории `config/`
- Файл учётных данных VPN: `secrets/vpn_auth.txt` (формат: `логин\nпароль`)

### 1. Клонировать репозиторий
```bash
git clone <url-репозитория>
cd all_in_one_vpn_proxy
```

### 2. Настроить окружение
```bash
cp .env.example .env
# Отредактировать .env, указав реальные секреты
nano .env
```

### 3. Добавить VPN конфиги
Поместите файлы `.ovpn` в директорию `config/`:
```bash
ls config/
# Albania.ovpn  Miami.ovpn  ...
```

### 4. Добавить учётные данные VPN
```bash
echo "ваш_vpn_логин" > secrets/vpn_auth.txt
echo "ваш_vpn_пароль" >> secrets/vpn_auth.txt
chmod 600 secrets/vpn_auth.txt
```

### 5. Запустить провижионер
```bash
cd tools
pip install -r requirements.txt
python provisioner.py --ovpn-dir ../config --out-dir ..
cd ..
```
Будут созданы:
- `compose/docker-compose.generated.yml`
- `haproxy/haproxy.generated.cfg`
- `database/populate_servers.sql`

### 6. Запустить VPN стек
```bash
docker compose -f compose/docker-compose.generated.yml up -d
```

### 7. Запустить стек администрирования
```bash
docker compose -f compose/docker-compose.admin.yml up -d
```

### 8. Запустить основной стек
```bash
docker compose up -d
```

### 9. Проверить работоспособность
```bash
chmod +x tools/healthcheck.sh
./tools/healthcheck.sh
```

### 10. Доступ к сервисам
| Сервис | URL |
|--------|-----|
| Backend API | http://localhost:8000 |
| Admin API | http://localhost:8001 |
| Admin UI | http://localhost:3000 |
| HTTP Прокси | localhost:8888 |
| Shadowsocks | localhost:8388 |
| HAProxy Stats | http://localhost:9000/stats |

### Обновление VPN серверов
После добавления новых файлов `.ovpn`:
```bash
python tools/provisioner.py --ovpn-dir config --out-dir .
docker compose -f compose/docker-compose.generated.yml up -d
```
Или нажмите кнопку **Re-provision** на странице Servers в Admin UI.

### Сборка браузерного расширения
```bash
cd extension
npm install
npm run build
# Загрузить папку dist/ как распакованное расширение в Chrome
```

### Сборка десктопного приложения
```bash
cd desktop
npm install
npm run tauri build
# Установщик: src-tauri/target/release/bundle/
```

### Устранение неполадок
- **Контейнеры не запускаются**: проверьте `docker compose logs <service>`
- **Провижионер не находит файлы**: убедитесь, что путь `--ovpn-dir` корректен
- **Ошибки аутентификации**: проверьте `secrets/vpn_auth.txt` и значение `JWT_SECRET` в `.env`
- **HAProxy 503**: VPN воркеры ещё не подключились к туннелю, подождите 30-60 секунд
