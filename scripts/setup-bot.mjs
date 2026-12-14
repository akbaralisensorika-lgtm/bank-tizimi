// Botni Netlify'dagi Mini App'ga ulash (bir marta, deploydan keyin ishga tushiriladi):
//   npm run setup-bot -- https://SIZNING-SAYT.netlify.app
// Token .env faylidan yoki TELEGRAM_BOT_TOKEN muhit o'zgaruvchisidan olinadi.
import fs from 'node:fs'
import crypto from 'node:crypto'

if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const TOKEN = process.env.TELEGRAM_BOT_TOKEN
const SITE = (process.argv[2] || process.env.WEBAPP_URL || '').replace(/\/$/, '')

if (!TOKEN) { console.error('❌ TELEGRAM_BOT_TOKEN topilmadi (.env faylini tekshiring)'); process.exit(1) }
if (!SITE.startsWith('https://')) { console.error('❌ Foydalanish: npm run setup-bot -- https://sizning-sayt.netlify.app'); process.exit(1) }

const secret = crypto.createHash('sha256').update(`webhook:${TOKEN}`).digest('hex').slice(0, 48)

async function call(method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload || {})
  })
  const data = await res.json()
  console.log(`${data.ok ? '✅' : '❌'} ${method}${data.ok ? '' : ': ' + data.description}`)
  return data
}

const me = await call('getMe')
if (!me.ok) process.exit(1)
console.log(`   Bot: @${me.result.username}`)

await call('setWebhook', { url: `${SITE}/api/bot`, secret_token: secret, allowed_updates: ['message'], drop_pending_updates: true })
await call('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Bank', web_app: { url: SITE } } })
await call('setMyCommands', { commands: [
  { command: 'start', description: 'Bosh menyu' },
  { command: 'app', description: 'Bank ilovasini ochish' },
  { command: 'help', description: 'Yordam' }
] })
await call('setMyDescription', { description: "Avtomatlashtirilgan raqamli bank: o'tkazmalar, to'lovlar, avto-to'lovlar, omonat va kreditlar. Boshlash uchun /start bosing." })
await call('setMyShortDescription', { short_description: "Raqamli bank — Telegram Mini App" })

const info = await call('getWebhookInfo')
console.log(`   Webhook: ${info.result?.url}`)
console.log(`\n🎉 Tayyor! Telegramda @${me.result.username} ni oching va /start bosing.`)
