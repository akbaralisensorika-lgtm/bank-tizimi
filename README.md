# Bank Tizimi — Telegram Mini App

Avtomatlashtirilgan raqamli bank ilovasi (React + Vite + Tailwind), Netlify'da ishlaydi va Telegram bot orqali Mini App sifatida ochiladi.

## Imkoniyatlar
- **Kirish:** ro'yxatdan o'tish, 4 xonali PIN (SHA-256 xesh), Telegram profili avtomatik olinadi
- **Kartalar:** Uzcard / Humo / Visa virtual kartalar, to'ldirish, bloklash, o'chirish
- **O'tkazmalar:** boshqa kartaga (Luhn tekshiruvi, 0.5% komissiya) va o'z kartalar orasida
- **To'lovlar:** mobil operatorlar, elektr, gaz, suv, internet, TV, ta'lim
- **Avtomatlashtirish:**
  - Avto-to'lovlar (har oyning belgilangan kunida)
  - Oylik takrorlanuvchi o'tkazmalar
  - Jamg'arma maqsadlariga oylik avto-ajratma
  - Omonat foizlarini oylik kapitalizatsiya bilan hisoblash
  - Kredit annuitet to'lovlarini avtomatik yechish
- **Tarix:** filtrlar, qidiruv, chiqimlar statistikasi, CSV eksport
- **Telegram bot:** /start, menyu tugmasi, har bir amal haqida chatga xabar (initData imzosi serverda tekshiriladi)

> Ma'lumotlar foydalanuvchi qurilmasida (localStorage, Telegram ID bo'yicha alohida) saqlanadi — bu demo/prototip. Haqiqiy bank uchun backend ma'lumotlar bazasi va to'lov shlyuzi kerak.

## Lokal ishga tushirish
```bash
npm install
npm run dev        # http://localhost:3000
```

## Netlify'ga joylash
1. Loyihani GitHub'ga yuklang va Netlify'da **Add new site → Import from Git** qiling
   (yoki `npx netlify-cli deploy --prod`).
2. Netlify → **Site configuration → Environment variables**:
   - `TELEGRAM_BOT_TOKEN` = bot tokeni
3. Qayta deploy qiling.

## Botni Mini App'ga ulash
Deploydan keyin bir marta:
```bash
npm run setup-bot -- https://SIZNING-SAYT.netlify.app
```
Bu skript webhook (`/api/bot`), menyu tugmasi ("Bank"), buyruqlar va bot tavsifini o'rnatadi.

## Tuzilma
```
src/store/BankContext.jsx   — bank mantiqi + avtomatlashtirish dvigateli
src/pages/                  — ekranlar
netlify/functions/bot.mjs   — Telegram webhook
netlify/functions/notify.mjs— Mini App → bot bildirishnomalari
scripts/setup-bot.mjs       — botni sozlash
```
