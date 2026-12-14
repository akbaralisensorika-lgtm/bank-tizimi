// Mini App → bot orqali foydalanuvchiga bildirishnoma: POST /api/notify
// initData imzosi tekshiriladi: xabar faqat imzo egasining o'ziga yuboriladi.
import { TOKEN, tgApi, verifyInitData, toHtml, json } from '../lib/telegram.mjs'

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'method not allowed' })
  if (!TOKEN) return json(500, { error: 'TELEGRAM_BOT_TOKEN sozlanmagan' })

  let body
  try { body = JSON.parse(event.body || '{}') } catch { return json(400, { error: 'bad json' }) }

  const user = verifyInitData(body.initData)
  if (!user?.id) return json(401, { error: 'invalid initData' })

  const text = String(body.text || '').slice(0, 1500)
  if (!text) return json(400, { error: 'empty text' })

  const res = await tgApi('sendMessage', { chat_id: user.id, text: toHtml(text), parse_mode: 'HTML' })
  return json(res.ok ? 200 : 502, { ok: !!res.ok })
}
