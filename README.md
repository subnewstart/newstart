# Сайт преподавателя — GitHub Pages + Supabase

Статический сайт без Node.js, Express, Amvera и отдельного сервера. GitHub Pages раздаёт файлы из `public/`, Supabase хранит заявки и обеспечивает вход преподавателя.

## 1. Настроить Supabase

1. Создайте проект на [supabase.com](https://supabase.com/).
2. В **Authentication → Users** добавьте пользователя преподавателя вручную: email и надёжный пароль. Публичную регистрацию пользователей оставьте выключенной.
3. Откройте `supabase/schema.sql`. Замените `teacher@example.com` на точный email созданного пользователя (в трёх политиках RLS), затем выполните весь SQL в **SQL Editor → New query → Run**.
4. В **Project Settings → API** скопируйте **Project URL** и публичный **anon / publishable key**.
5. В файле `public/supabase-config.js` вставьте их в `url` и `anonKey`. Этот файл будет опубликован вместе с сайтом — это нормально только для anon/publishable key.

**Никогда не вставляйте в `supabase-config.js` `service_role` / `secret` key.** Он обходит RLS и не должен попадать в браузер или GitHub.

## 2. Загрузить на GitHub Pages

1. Создайте GitHub-репозиторий. Загрузите в него содержимое этой папки (папку `public` и папку `.github` нужно сохранить). Основная ветка должна называться `main`.
2. В репозитории откройте **Settings → Pages**. В разделе **Build and deployment** выберите **GitHub Actions**.
3. Дождитесь завершения workflow **Deploy static site to GitHub Pages** во вкладке **Actions**.
4. Сайт будет доступен по адресу `https://ВАШ-ЛОГИН.github.io/ИМЯ-РЕПОЗИТОРИЯ/`.
5. В `public/index.html` замените тестовый URL `https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPOSITORY/` в canonical и Open Graph meta на фактический адрес.

Если используется не проектный, а пользовательский домен `https://ВАШ-ЛОГИН.github.io/`, адреса тоже нужно указать в canonical/og:url.

## 3. Настроить адреса Supabase Auth

В Supabase откройте **Authentication → URL Configuration**:
- **Site URL** — фактический URL сайта GitHub Pages;
- **Redirect URLs** — добавьте этот URL и при необходимости `https://ВАШ-ЛОГИН.github.io/**`.

Для обычного входа по email/паролю перенаправление не требуется, но корректные URL пригодятся для восстановления пароля и будущих auth-сценариев.

## 4. Проверка

- Откройте сайт и отправьте тестовое сообщение через форму обратной связи.
- Отправьте тестовую заявку на консультацию.
- Откройте `https://ВАШ-ЛОГИН.github.io/ИМЯ-РЕПОЗИТОРИЯ/admin.html`, войдите email и паролем преподавателя.
- Проверьте поиск, отметку «Прочитано», удаление и экспорт CSV.
- Откройте сайт в приватном окне и убедитесь, что без входа нельзя читать сообщения.

## Доступ и безопасность

- Посетители могут только добавлять записи в `messages` и `bookings`. Чтение, изменение и удаление сообщений разрешены только аутентифицированному пользователю с email, прописанным в RLS-политиках.
- В админке используется Supabase Auth; пароль не хранится в исходниках сайта.
- Не включайте публичную регистрацию. Создавайте учётную запись преподавателя вручную в Supabase.
- Публичный anon/publishable key не является секретом: безопасность обеспечивают RLS-политики.
- Схема включает права на вставку в обе таблицы и административные права только для `messages`.

## Структура

```text
.
├── .github/workflows/deploy.yml
├── public/                 # статические файлы сайта и админки
│   ├── index.html
│   ├── admin.html
│   ├── script.js
│   ├── supabase-config.js  # заполнить URL и anon/publishable key
│   ├── style.css
│   ├── thanks.html
│   └── 404.html
└── supabase/schema.sql     # таблицы, grants и RLS
```
