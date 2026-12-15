# Архитектура и развёртывание Repair Time

## 1. Общая информация

Repair Time — небольшой коммерческий сайт ремонтной компании с административной панелью.

Стек проекта:

- Astro — статическая генерация страниц (SSG).
- React, TypeScript, Tailwind CSS.
- Directus 11 — headless CMS.
- PostgreSQL 16 — база данных.
- Docker и Docker Compose.
- Nginx — reverse proxy.
- GitHub Actions — CI/CD.
- GitHub Container Registry (GHCR) — хранение Docker-образов.

Ожидаемая посещаемость — до 100–500 пользователей в сутки. Необходимо избегать избыточного усложнения архитектуры и учитывать ограниченные ресурсы VPS.

## 2. Особенности Astro

Все страницы сайта генерируются статически во время сборки (`npm run build`). Контент для страниц получается из Directus на этапе сборки.

Исключение — серверный API-эндпоинт для отправки формы обратной связи, расположенный в `src/pages/`. Он выполняется во время обработки HTTP-запроса и сохраняет заявки в Directus.

Используется `@astrojs/node` с `mode: "standalone"`.

Требования:

- Сохранить статическую генерацию страниц.
- Не переводить весь проект на SSR.
- Использовать `prerender = false` для серверного эндпоинта.
- Использовать `astro:env/server` для серверных переменных окружения.
- Удалить привязку к GitHub Pages (`base: "/repair-time"`) при переходе на собственный домен.

## 3. Локальная разработка

На локальном компьютере:

- Astro запускается через `npm run dev`.
- Directus и PostgreSQL запускаются через существующий `docker-compose.yml`.
- Переменные окружения находятся в `.env`.
- Directus доступен по адресу `http://localhost:8055`.

Локальная разработка не должна зависеть от production-инфраструктуры.

## 4. Production-окружение

На VPS работают три Docker-контейнера:

| Сервис     | Назначение                           |
| ---------- | ------------------------------------ |
| `astro`    | Статические страницы и серверный API |
| `directus` | CMS и API                            |
| `database` | PostgreSQL                           |

Все контейнеры находятся в общей сети Docker Compose.

Nginx и Certbot устанавливаются непосредственно на VPS, вне Docker.

Маршрутизация:

- `https://vremya-remont.ru/` → Nginx → `127.0.0.1:3000` → Astro.
- `https://cms.example.ru` → Nginx → `127.0.0.1:8055` → Directus.
- Astro обращается к Directus во время выполнения через `http://directus:8055`.
- Directus обращается к PostgreSQL через `database:5432`.

Порты Astro и Directus публикуются только на loopback-интерфейсе. PostgreSQL не публикует порт на хосте.

База данных и загруженные изображения хранятся в постоянных Docker Volumes:

- `postgres_data`;
- `directus_uploads`.

`cms.example.ru` в примерах обозначает адрес Directus. Публичный адрес сайта задаётся в `site` в `astro.config.mjs`.

### Сжатие статических ответов сайта

Проверьте заголовки главной страницы и файлов CSS и JS из `/_astro/` на фактическом HTTPS-адресе. Для проверки используйте GET-запрос `curl -sS -D - -o /dev/null -H 'Accept-Encoding: br, gzip' <URL>`. Ожидается `Content-Encoding: gzip` или `br` и `Vary: Accept-Encoding`.

Если сжатия нет, добавьте следующие директивы в существующий блок `server` сайта, который проксирует запросы в Astro.

```nginx
gzip on;
gzip_vary on;
gzip_comp_level 5;
gzip_min_length 1024;
gzip_types text/css text/javascript application/javascript;
```

Выполните `sudo nginx -t`, затем `sudo systemctl reload nginx` и повторите проверку HTTP-заголовков. Для оценки Performance запустите Lighthouse на главной странице с холодным кэшем по три раза на каждом профиле и сравните медианы с замерами предыдущей сборки.

## 5. Структура репозитория

```text
repair-time/
├── .github/
│   └── workflows/
│       └── deploy.yml
├── docs/
├── public/
├── scripts/
│   ├── backup.sh
│   └── deploy.sh
├── src/
├── .env
├── .env.example
├── .gitignore
├── .dockerignore
├── AGENTS.md
├── astro.config.mjs
├── docker-compose.yml
├── docker-compose.prod.yml
├── Dockerfile
├── package.json
├── package-lock.json
└── tsconfig.json
```

`docker-compose.yml` предназначен для локальной разработки.

`docker-compose.prod.yml` предназначен для production и хранится в Git для версионирования инфраструктуры. Его копия размещается на VPS.

`Dockerfile` предназначен для сборки production-образа Astro в GitHub Actions.

## 6. Структура VPS

```text
/opt/repair-time/
├── .env
├── docker-compose.prod.yml
└── scripts/
    ├── backup.sh
    └── deploy.sh

/var/backups/repair-time/

/etc/nginx/
/etc/letsencrypt/
/etc/docker/
```

Исходный код Astro, Node.js, npm и Git-репозиторий не требуются на VPS для работы приложения.

Для управления сервером используется пользователь `deploy`.

## 7. CI/CD

Сборка приложения происходит на стороне GitHub Actions, а не на VPS.

Процесс развёртывания:

1. Разработчик выполняет push в ветку `main` репозитория компании.
2. GitHub Actions получает исходный код.
3. Docker выполняет многоэтапную сборку образа Astro.
4. Astro получает актуальный контент из production Directus через публичный HTTPS-адрес.
5. Генерируются статические страницы и собирается серверный эндпоинт.
6. Готовый Docker-образ публикуется в приватном GHCR.
7. GitHub Actions подключается к VPS через SSH отдельным CI/CD-ключом.
8. VPS скачивает новый образ и пересоздаёт только контейнер Astro.
9. Проверяется доступность приложения.

Команды обновления на VPS:

```bash
docker compose -f docker-compose.prod.yml pull astro
docker compose -f docker-compose.prod.yml up -d --no-deps astro
```

Directus и PostgreSQL не должны перезапускаться при каждом обновлении Astro.

Production Compose должен использовать `image`, а не `build` для сервиса Astro.

Образы должны иметь тег `latest` и уникальный тег сборки для возможности отката.

Обновление Compose-файла и серверных скриптов выполняется отдельно от обычного деплоя приложения.

## 8. Переменные окружения

Необходимо строго разделять build-time и runtime переменные.

### GitHub Actions (build-time)

```dotenv
DIRECTUS_URL=https://cms.example.ru
DIRECTUS_PUBLIC_URL=https://cms.example.ru
DIRECTUS_TOKEN=
```

`DIRECTUS_TOKEN` используется только для чтения контента во время статической генерации.

Во время сборки Astro скачивает оригиналы фотографий Hero и блока «О компании» через `DIRECTUS_URL` и сохраняет оптимизированные версии в `dist`. Публичные ссылки на фото портфолио формируются из `DIRECTUS_PUBLIC_URL`, а при пустом значении используется `DIRECTUS_URL`. Перед первой сборкой с пресетами выполните `npm run directus:setup:portfolio` для целевого экземпляра Directus.

При сетевой ошибке или обрыве чтения ответа сборка повторяет скачивание оригинала до двух раз. На каждую попытку отводится 20 секунд. В журнале сборки указываются путь файла, номер попытки и доступные детали ошибки Node.js. Если все попытки завершаются ошибкой, сборка останавливается.

Токен передаётся через GitHub Actions Secrets и Docker Build Secrets. Не передавать секреты через Docker ARG и не копировать `.env` в образ.

### VPS (runtime)

```dotenv
DIRECTUS_URL=http://directus:8055
DIRECTUS_PUBLIC_URL=https://cms.example.ru
DIRECTUS_CALLBACK_TOKEN=

DIRECTUS_SECRET=
ADMIN_EMAIL=
ADMIN_PASSWORD=

POSTGRES_DB=
POSTGRES_USER=
POSTGRES_PASSWORD=

ASTRO_IMAGE=
```

`DIRECTUS_CALLBACK_TOKEN` используется серверным эндпоинтом для создания заявок.

Публичный приём заявок временно выключен через `callbackRequestsEnabled` в `src/features/contacts/model/callbackRequestsEnabled.ts`. Форма остаётся видимой в блоке контактов и в диалогах на широких экранах, но поля и кнопка отправки отключены. `POST /api/callback-requests` возвращает `503` до чтения данных формы. Чтобы возобновить приём после подачи уведомления в Роскомнадзор, установите значение `true` и разверните новую сборку.

Контейнер Astro не должен получать пароли PostgreSQL, администратора Directus и `DIRECTUS_SECRET`.

`DIRECTUS_PUBLIC_URL` используется для публичного адреса CMS и при необходимости для формирования доступных браузеру ссылок на изображения.

Перед добавлением новых переменных необходимо проверить существующую реализацию клиента Directus и схему `env` в `astro.config.mjs`.

Astro генерирует `robots.txt`, `sitemap-index.xml` и `sitemap-0.xml` с публичным адресом сайта. В карте сайта указана только главная страница. Шаблон страниц по умолчанию задаёт `noindex`, поэтому роботы могут прочитать этот метатег при обходе документов `/privacy/policy/` и `/privacy/consent/`. Docker-сборка проверяет наличие этих файлов и переносит их вместе с `dist` в итоговый образ.

## 9. Обновление контента

Поскольку используется SSG, изменение контента в Directus требует пересборки Astro.

Directus Flow должен запускать GitHub Actions через GitHub API при изменении коллекций, отвечающих за содержимое сайта.

Создание заявок в `callback_requests` не должно инициировать пересборку.

Docker-кэш не должен препятствовать получению актуального контента при повторной сборке без изменения исходного кода.

## 10. Безопасность и обслуживание

- SSH-аутентификация по ключам.
- Отдельный SSH-ключ для CI/CD.
- Запрет SSH-входа под root.
- UFW и Fail2ban.
- HTTPS через Let's Encrypt.
- Минимально необходимые разрешения токенов Directus.
- Секреты не должны попадать в Git, Docker-образы, клиентский JavaScript, HTML или логи.
- Ежедневное резервное копирование PostgreSQL и изображений Directus.
- Хранение резервных копий вне директории проекта, включая внешнее хранилище.
- Ротация логов и контроль дискового пространства.

## 11. Правила внесения изменений

При работе над проектом:

- Сначала изучать существующую реализацию, а не заменять её без необходимости.
- Сохранять текущую архитектуру приложения.
- Учитывать различия локального и production-окружения.
- Учитывать различия build-time и runtime.
- Не нарушать статическую генерацию и работу серверного эндпоинта.
- Не добавлять лишние зависимости и инфраструктурные сервисы.
- Не допускать потери данных PostgreSQL и Directus при обновлении контейнеров.
- Проверять совместимость изменений с Docker и GitHub Actions.
- Поддерживать документацию развёртывания в актуальном состоянии.
- Не считать описанную production-инфраструктуру уже полностью реализованной: это целевая архитектура, которую необходимо сопоставлять с текущим состоянием репозитория.
