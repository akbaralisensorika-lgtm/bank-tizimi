// Umumiy Telegram yordamchilari (Netlify funksiyalari uchun)
import crypto from 'node:crypto'

export const TOKEN = process.env.TELEGRAM_BOT_TOKEN
export const WEBAPP_URL = process.env.WEBAPP_URL || process.env.URL

export async function tgApi(method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  return res.json()
}

// Webhook so'rovlari haqiqatan Telegramdan kelganini tekshirish uchun maxfiy kalit.
// Tokendan hosil qilinadi, shuning uchun alohida env o'zgaruvchi kerak emas.
export function webhookSecret(token = TOKEN) {
  return crypto.createHash('sha256').update(`webhook:${token}`).digest('hex').slice(0, 48)
}

// Telegram Mini App initData imzosini tekshirish
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
export function verifyInitData(initData, maxAgeSec = 86400) {
  if (!initData || !TOKEN) return null
  const params = new URLSearchParams(initData)
  const hash = params.get('hash')
  if (!hash) return null
  params.delete('hash')
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n')
  const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()
  const calc = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex')
  if (calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null
  const authDate = Number(params.get('auth_date'))
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null
  try { return JSON.parse(params.get('user')) } catch { return null }
}

export function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// *qalin* → <b>qalin</b> (xavfsiz HTML)
export function toHtml(text) {
  return escapeHtml(text).replace(/\*([^*\n]+)\*/g, '<b>$1</b>')
}

export const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
})
