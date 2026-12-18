# UTM: как читать и какие ссылки давать

## 1. Кнопки на сайте → emcd.io (настроено автоматически)

Каждая ссылка на регистрацию EMCD получает метки:

| Параметр | Значение |
|---|---|
| `promo` | `LETITHASH` (не меняется) |
| `utm_source` / `utm_medium` / `utm_campaign` / `utm_term` | откуда человек пришёл на лендинг (его метки). Если пришёл без меток: `letithash.com` / `referral` / `let_it_hash` |
| `utm_content` | **какая кнопка**. Если у посетителя был свой `utm_content`: `<его>__<кнопка>` |
| `gclid`, `fbclid`, `yclid`, `utm_id` | передаются как есть |

Кнопки (`utm_content`):

| id | Где |
|---|---|
| `header_join` | шапка, «Join» |
| `hero_start_mining` | первый экран, «Start mining with EMCD» |
| `prizes_create_account` | блок призов, «Create an account» |
| `how_join_campaign` | «Как участвовать», «Join the campaign» |
| `footer_join` | футер, «Join» |
| `mobile_sticky_join` | закреплённая кнопка внизу экрана на телефоне |
| `terms_join` | страница T&C, «Join» |

Пример: человек пришёл из RU-Telegram по `?utm_source=telegram&utm_medium=social&utm_campaign=let_it_hash&utm_content=launch_ru` и нажал главную кнопку →
`https://emcd.io/auth/registration?promo=LETITHASH&utm_source=telegram&utm_medium=social&utm_campaign=let_it_hash&utm_content=launch_ru__hero_start_mining`

## 2. Ссылки на лендинг для каналов продвижения

Шаблон: `https://letithash.com/?lang=<язык>&utm_source=<площадка>&utm_medium=<тип>&utm_campaign=let_it_hash&utm_content=<пост/креатив>`

Пишите метки строчными латинскими буквами, без пробелов (`_` вместо пробела).

| Канал | Ссылка |
|---|---|
| Telegram RU (@Emcdnews), анонс | `https://letithash.com/?lang=ru&utm_source=telegram&utm_medium=social&utm_campaign=let_it_hash&utm_content=tg_ru_launch` |
| Telegram EN (@emcdworld), анонс | `https://letithash.com/?lang=en&utm_source=telegram&utm_medium=social&utm_campaign=let_it_hash&utm_content=tg_en_launch` |
| Telegram ZH (@emcd_zh) | `https://letithash.com/?lang=zh&utm_source=telegram&utm_medium=social&utm_campaign=let_it_hash&utm_content=tg_zh_launch` |
| X (@emcd_io) | `https://letithash.com/?lang=en&utm_source=x&utm_medium=social&utm_campaign=let_it_hash&utm_content=x_launch` |
| X ZH (@emcd_zh) | `https://letithash.com/?lang=zh&utm_source=x&utm_medium=social&utm_campaign=let_it_hash&utm_content=x_zh_launch` |
| LinkedIn | `https://letithash.com/?lang=en&utm_source=linkedin&utm_medium=social&utm_campaign=let_it_hash&utm_content=li_launch` |
| Email, действующие майнеры | `https://letithash.com/?lang=ru&utm_source=email&utm_medium=crm&utm_campaign=let_it_hash&utm_content=existing_miners` |
| Email, неактивные майнеры | `https://letithash.com/?lang=ru&utm_source=email&utm_medium=crm&utm_campaign=let_it_hash&utm_content=inactive_miners` |
| Push в приложении | `https://letithash.com/?utm_source=app&utm_medium=push&utm_campaign=let_it_hash&utm_content=push_launch` |
| Sales / аккаунт-менеджеры | `https://letithash.com/?utm_source=sales&utm_medium=direct&utm_campaign=let_it_hash&utm_content=<имя_менеджера>` |
| Платная реклама | `utm_source=<площадка>&utm_medium=cpc&utm_campaign=let_it_hash&utm_content=<креатив>` |

Для напоминаний меняйте только `utm_content`: `tg_ru_reminder_1`, `tg_ru_last_chance` и т.д.
`?lang=` открывает сайт сразу на нужном языке.

## 3. Где смотреть

- **GA4 (emcd.io web)**: Отчёты → Привлечение → Привлечение трафика; параметры «Источник/канал сеанса» и «Содержание объявления в сеансе» (= utm_content). Фильтр «Имя хоста» = letithash.com — только лендинг.
- Клики по кнопкам на лендинге — событие `cta_click`, параметр `cta_id`.
- **Продуктовая аналитика EMCD** — если emcd.io сохраняет `utm_*` и `promo` при регистрации, по ним видно, какой канал и какая кнопка привели зарегистрированного участника.
