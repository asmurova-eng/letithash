# Let It Hash — letithash.com

Лендинг праздничной акции EMCD Mining Pool «Let It Hash», перенесённый с `letithash.emcd.io` на отдельный домен `letithash.com`.
Статический сайт без бэкенда. Собирается из GitHub и публикуется в GitHub Pages с HTTPS.

## Структура

```
config/site.config.json   ← ВСЕ настройки: домен, GTM ID, ссылки, даты, промокод, T&C, cookie-баннер
content/terms/en.md, ru.md ← тексты Terms & Conditions (EN/RU)
site/                      ← страница
  index.html               ← разметка
  i18n/{en,ru,es,zh}.json  ← тексты на 4 языках
  css/, js/                ← стили и логика (app.js — интерфейс, analytics.js — аналитика)
  assets/                  ← картинки кампании (из оригинала)
analytics/gtm-container.json ← готовый контейнер GTM для импорта
scripts/                   ← build, check, локальный сервер, импорт оригинала
docs/ANALYTICS.md          ← события, UTM, GA4/GTM, consent
docs/DNS-NAMECHEAP.md      ← DNS-записи для домена
.github/workflows/         ← deploy.yml (автодеплой), import-original.yml (скачать оригинал)
```

## Как это работает

1. Любой коммит в `main` запускает **Build & deploy**: сборка → проверки → публикация. Через 1–2 минуты изменения видны на сайте.
2. Сборка (`scripts/build.mjs`) создаёт отдельную страницу на каждый язык (`/`, `/ru/`, `/es/`, `/zh/` — со своими title, description, Open Graph и hreflang), подставляет значения из конфига, переносит EN-тексты в HTML, собирает страницы T&C из markdown, вставляет GTM и consent, создаёт `CNAME`, `sitemap.xml` и `robots.txt`.
3. Проверка (`scripts/check.mjs`) остановит деплой, если найдёт битую внутреннюю ссылку, несуществующий якорь, незаполненный плейсхолдер, ссылку на `letithash.emcd.io` или недостающий перевод.

## Частые изменения (без программиста, прямо в GitHub через веб)

| Что | Где |
|---|---|
| Обновить T&C | `content/terms/en.md` / `ru.md` → ✏️ Edit → Commit |
| Вести T&C на внешний документ | `config/site.config.json` → `terms.external_url.<lang>` |
| Включить аналитику | `config/site.config.json` → `analytics.gtm_id` |
| Сменить домен | `config/site.config.json` → `site.url` + Settings → Pages → Custom domain |
| Поменять текст на сайте | `site/i18n/<lang>.json` |
| SEO-заголовок, описание, тексты превью для соцсетей | `site/i18n/<lang>.json` → `meta.title`, `meta.description`, `og.title`, `og.description`, `og.image_alt` |
| Картинка превью для соцсетей | `site/og/og-<lang>.jpg` (1200×630); если файла для языка нет — берётся `og-en.jpg` |
| Ссылка регистрации / промокод / дедлайн таймера | `config/site.config.json` → `links`, `campaign` |
| Cookie-баннер, страны с opt-in | `config/site.config.json` → `consent` |
| Фирменный шрифт Roobert PRO | положить `.woff2` в `site/fonts/roobert/` (имена — в README там же) |

## Локально

```bash
npm ci
npm run dev      # сборка + http://localhost:8080
npm run check    # проверки
```

Для отладки аналитики поставьте `analytics.debug: true`, тогда события будут выводиться в консоль браузера.

## Перенос оригинала

`Actions → Import original site → Run workflow` скачивает `letithash.emcd.io` (только чтение, оригинал не меняется) и открывает Pull Request:
- `site/assets/`, favicon, og-image — оригинальные картинки вместо заглушек;
- `reference/original/` — полная копия оригинала для сверки 1:1;
- `reference/TRACKING-FOUND.txt`, `BACKEND-CALLS.txt` — какие трекеры и API использовал оригинал.

Для этого в Settings → Actions → General должна быть включена опция «Allow GitHub Actions to create and approve pull requests».

## Зависимости от бэкенда

Сайт статический. Таймер, калькулятор, копирование промокода и переключение языков работают в браузере. Внешние зависимости только такие:
- `https://emcd.io/auth/registration?promo=LETITHASH` — регистрация (все CTA);
- Google Tag Manager / GA4 — после того как будет указан ID.

Участие в акции (активация промокода, хешрейт, 14 дней) учитывается на стороне EMCD, а не на этом сайте.

## Безопасность

- В репозитории нет секретов. GTM ID и GA4 ID публичны по своей природе: они всё равно видны в коде любой страницы.
- `.env*` в `.gitignore`. Если понадобятся токены, храните их в Settings → Secrets.
- Шрифты хранятся на самом сайте, запросов к Google Fonts нет.
