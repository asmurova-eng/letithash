# UTM: как читать и какие ссылки давать

## 1. Кнопки на сайте → emcd.io (настроено автоматически, схема как у оригинального лендинга)

| Параметр | Значение |
|---|---|
| `promo` | `LETITHASH` |
| `utm_source` / `utm_medium` | метки посетителя; если пришёл без них — `landing` / `website` |
| `utm_campaign` | всегда `let_it_hash_2026` |
| `utm_content` | **какая кнопка**; если у посетителя был свой `utm_content`: `<кнопка>__<его>` |
| `utm_term`, `utm_id`, `ref`, `gclid`, `fbclid`, `yclid` | передаются как есть |

Кнопки (`utm_content` и параметр `cta` события `sign_up_click`):

| id | Где |
|---|---|
| `header` | шапка, «Участвовать» |
| `hero` | первый экран, «Начать майнинг на EMCD» |
| `prizes` | блок призов, «Создать аккаунт» |
| `how_it_works` | «Как участвовать», «Участвовать в акции» |
| `footer_cta` | футер, «Участвовать» |
| `mobile_sticky` | закреплённая кнопка внизу экрана на телефоне |
| `terms` | страница T&C, «Участвовать» |

Пример: человек пришёл из RU-Telegram по `?utm_source=telegram&utm_medium=social&utm_campaign=let_it_hash_2026&utm_content=tg_ru_launch` и нажал главную кнопку →
`https://emcd.io/auth/registration?promo=LETITHASH&utm_source=telegram&utm_medium=social&utm_campaign=let_it_hash_2026&utm_content=hero__tg_ru_launch`

## 2. Ссылки на лендинг для каналов продвижения

Шаблон: `https://letithash.com/<язык>/?utm_source=<площадка>&utm_medium=<тип>&utm_campaign=let_it_hash_2026&utm_content=<пост/креатив>`

Пишите метки строчными латинскими буквами, без пробелов (`_` вместо пробела).

| Канал | Ссылка |
|---|---|
| Telegram RU (@Emcdnews), анонс | `https://letithash.com/ru/?utm_source=telegram&utm_medium=social&utm_campaign=let_it_hash_2026&utm_content=tg_ru_launch` |
| Telegram EN (@emcdworld), анонс | `https://letithash.com/?utm_source=telegram&utm_medium=social&utm_campaign=let_it_hash_2026&utm_content=tg_en_launch` |
| Telegram ZH (@emcd_zh) | `https://letithash.com/zh/?utm_source=telegram&utm_medium=social&utm_campaign=let_it_hash_2026&utm_content=tg_zh_launch` |
| X (@emcd_io) | `https://letithash.com/?utm_source=x&utm_medium=social&utm_campaign=let_it_hash_2026&utm_content=x_launch` |
| X ZH (@emcd_zh) | `https://letithash.com/zh/?utm_source=x&utm_medium=social&utm_campaign=let_it_hash_2026&utm_content=x_zh_launch` |
| LinkedIn | `https://letithash.com/?utm_source=linkedin&utm_medium=social&utm_campaign=let_it_hash_2026&utm_content=li_launch` |
| Email, действующие майнеры | `https://letithash.com/ru/?utm_source=email&utm_medium=crm&utm_campaign=let_it_hash_2026&utm_content=existing_miners` |
| Email, неактивные майнеры | `https://letithash.com/ru/?utm_source=email&utm_medium=crm&utm_campaign=let_it_hash_2026&utm_content=inactive_miners` |
| Push в приложении | `https://letithash.com/?utm_source=app&utm_medium=push&utm_campaign=let_it_hash_2026&utm_content=push_launch` |
| Sales / аккаунт-менеджеры | `https://letithash.com/?utm_source=sales&utm_medium=direct&utm_campaign=let_it_hash_2026&utm_content=<имя_менеджера>` |
| Платная реклама | `utm_source=<площадка>&utm_medium=cpc&utm_campaign=let_it_hash_2026&utm_content=<креатив>` |

Для напоминаний меняйте только `utm_content`: `tg_ru_reminder_1`, `tg_ru_last_chance` и т.д.
`/ru/`, `/es/`, `/zh/` открывают сайт сразу на нужном языке (английский — просто `/`). У каждой версии свой SEO-заголовок и своя картинка-превью для соцсетей.

## 3. Где смотреть

- **GA4 (emcd.io web)**: Отчёты → Привлечение → Привлечение трафика; параметры «Источник/канал сеанса» и «Содержание объявления в сеансе» (= utm_content). Фильтр «Имя хоста» = letithash.com — только лендинг.
- Клики по кнопкам на лендинге — событие `sign_up_click`, параметр `cta`.
- **Продуктовая аналитика EMCD** — если emcd.io сохраняет `utm_*` и `promo` при регистрации, по ним видно, какой канал и какая кнопка привели зарегистрированного участника.
