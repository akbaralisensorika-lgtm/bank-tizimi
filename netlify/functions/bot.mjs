// Telegram bot webhook: /.netlify/functions/bot  (yoki /api/bot)
import { TOKEN, WEBAPP_URL, tgApi, webhookSecret, escapeHtml, json } from '../lib/telegram.mjs'

const openAppKeyboard = () => ({
  inline_keyboard: [[{ text: '🏦 Bankni ochish', web_app: { url: WEBAPP_URL } }]]
})

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(200, { ok: true, info: 'Telegram webhook endpoint' })
  if (!TOKEN) return json(500, { error: 'TELEGRAM_BOT_TOKEN sozlanmagan' })

  // So'rov Telegramdan kelganini tekshirish
  const secret = event.headers['x-telegram-bot-api-secret-token']
  if (secret !== webhookSecret()) return json(401, { error: 'unauthorized' })

  let update
  try { update = JSON.parse(event.body || '{}') } catch { return json(200, { ok: true }) }

  const msg = update.message
  if (!msg?.chat) return json(200, { ok: true })
  const chatId = msg.chat.id
  const name = escapeHtml(msg.from?.first_name || 'mijoz')
  const text = (msg.text || '').trim()
  const cmd = text.split(/[\s@]/)[0].toLowerCase()

  try {
    if (cmd === '/start' || cmd === '/app') {
      await tgApi('sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text:
          `Assalomu alaykum, <b>${name}</b>! 👋\n\n` +
          `<b>Bank Tizimi</b> — avtomatlashtirilgan raqamli bank:\n` +
          `💳 Kartalar va o'tkazmalar\n` +
          `🧾 Kommunal va mobil to'lovlar\n` +
          `🤖 Avto-to'lovlar va jamg'arma maqsadlari\n` +
          `🏦 Omonat va kreditlar (foiz va to'lovlar avtomatik)\n\n` +
          `Har bir amal haqida shu chatga xabar keladi. Boshlash uchun tugmani bosing 👇`,
        reply_markup: openAppKeyboard()
      })
    } else if (cmd === '/help') {
      await tgApi('sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text:
          `<b>Buyruqlar:</b>\n/start — Bosh menyu\n/app — Ilovani ochish\n/help — Yordam\n\n` +
          `Ilovani pastdagi <b>"Bank"</b> menyu tugmasi orqali ham ochishingiz mumkin.`,
        reply_markup: openAppKeyboard()
      })
    } else {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: "Bank amallarini bajarish uchun ilovani oching 👇",
        reply_markup: openAppKeyboard()
      })
    }
  } catch (e) {
    console.error('Bot xatosi:', e)
  }
  // Telegram qayta yubormasligi uchun har doim 200
  return json(200, { ok: true })
}
