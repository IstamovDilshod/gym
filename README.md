# Gym Progress Tracking Bot + Mini App

Telegram bot va uning yonidagi **Mini App** ("Open" tugmasi): mashqlar, setlar (og'irlik × takrorlash), mashg'ulotlar tarixi va o'sish grafiklari. 3 til: O'zbekcha, Русский, English.

## Nima bor
**Bot (chatda):** `/start`, `/workout`, set yozish (`80x8`), `/undo`, `/history`, `/unit`, `/language`, `/help`, `/app`.

**Mini App (bot yonidagi "Open" tugmasi):**
- 🏋️ **Mashg'ulot** — boshlash, mashq tanlash (qidiruv va guruh filtri), og'irlik/takrorlash (+/− tugmalar), oldingi natija ko'rsatiladi, oxirgi setni bekor qilish, tugatish va xulosa
- 📜 **Tarix** — mashg'ulotlar ro'yxati va har birining tafsiloti
- 📈 **O'sish** — mashq bo'yicha grafik: eng og'ir set, taxminiy 1RM (Epley), hajm; rekord
- ⚙️ **Sozlamalar** — til (uz/ru/en), birlik (kg/lb)
- O'z mashqini qo'shish (50 tagacha)

Bot va Mini App **bitta bazani** ishlatadi: chatda yozgan set ilovada ham ko'rinadi va aksincha.

## Ishga tushirish

### 1) Faqat bot (Mini App'siz)
```bash
python -m venv .venv && source .venv/bin/activate      # Windows: python -m venv env && env\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                    # Windows: copy .env.example .env
# .env ichiga BOT_TOKEN yozing
python bot.py
```

### 2) Bot + Mini App (lokal sinov)
Telegram Mini App uchun **HTTPS manzil** shart. Kompyuteringizdagi serverni vaqtincha HTTPS qilish uchun tunnel kerak:

1. Botni ishga tushiring (1-qadam) — Mini App serveri `8080` portda ishlaydi.
2. Boshqa terminalda tunnel oching (ikkalasidan biri):
   - **Cloudflare** (ro'yxatdan o'tish shart emas): `winget install Cloudflare.cloudflared`, so'ng
     `cloudflared tunnel --url http://localhost:8080`
   - **ngrok**: `ngrok http 8080`
3. Chiqqan `https://....trycloudflare.com` (yoki ngrok) manzilini `.env` ga yozing:
   ```
   WEBAPP_URL=https://xxxx.trycloudflare.com
   ```
4. Botni to'xtatib (`Ctrl+C`) qayta ishga tushiring: `python bot.py`
5. Telegramda botga `/start` yoki `/app` yuboring. Yozish maydoni yonida **🏋️ App** tugmasi paydo bo'ladi.

> Bepul tunnel manzili har safar o'zgaradi — tunnelni qayta ochsangiz, `.env` dagi `WEBAPP_URL` ni yangilang va botni qayta ishga tushiring.
> Doimiy ishlashi uchun serverga (VPS, Railway, Render) joylang va o'z domeningizni ulang.

### 3) Docker (PostgreSQL bilan)
```bash
# .env: BOT_TOKEN=...  va  WEBAPP_URL=https://sizning-domen.uz
docker compose up -d --build
```
Mini App `8080` portda ishlaydi; uni Caddy/Nginx orqali HTTPS qiling.

### Brauzerda sinash (Telegramsiz)
`.env` ga `DEV_USER_ID=123456789` yozing (faqat lokal!), botni ishga tushiring va http://localhost:8080 ni oching. API hujjatlari: http://localhost:8080/docs

> Interfeys React/Tailwind/shriftlarni CDN'dan yuklaydi — internet kerak. Fon rasmi: `webapp/static/assets/bg.jpg` ga qo'ysangiz chiqadi.

## Testlar
```bash
pytest -q
```
Parser, 1RM, birliklar, til fayllari va `initData` imzosini tekshirish.

## Tuzilma
```
bot.py                  # kirish nuqtasi: bot + Mini App serveri
config.py               # BOT_TOKEN, DATABASE_URL, WEBAPP_URL, PORT
db/                     # models, session, crud, seed_exercises
handlers/               # start, workout
keyboards/builders.py
middlewares/user.py
services/               # parser, one_rm, units, i18n, webapp_auth (initData imzosi)
webapp/server.py        # FastAPI: JSON API + statik sahifa
webapp/static/index.html# Mini App: Tailwind (CDN) + React (CDN, build kerak emas)
webapp/static/js/       # App.js, api.js, i18n.js, components/*, views/* (har biri alohida fayl)
locales/                # bot matnlari (Mini App matnlari webapp/static/js/i18n.js da)
tests/
```

## Xavfsizlik
Mini App API har so'rovda Telegram `initData` imzosini tekshiradi (`services/webapp_auth.py`, 24 soatdan eski bo'lsa rad etiladi). Foydalanuvchi faqat o'z ma'lumotini ko'radi.

## Muhim eslatmalar
- `handlers/workout.py` oxirida set yozish va `fallback` turadi; ularni yuqoriga ko'chirmang.
- FSM holati `MemoryStorage`da: bot qayta ishga tushsa, chatdagi tanlangan mashq unutiladi (Mini App'ga ta'sir qilmaydi). Ommaviy chiqarishdan oldin `RedisStorage`ga o'ting.
- Vaqtlar UTC'da saqlanadi.
- Jadvallar `create_all` bilan yaratiladi. Sxema o'zgarganda Alembic qo'shing.

## Hali yo'q
Rekord (PR) bildirishi, `/export`, `/delete_data`, `/stats`, kardio guruhi, premium va to'lov, throttling, Sentry, webhook.