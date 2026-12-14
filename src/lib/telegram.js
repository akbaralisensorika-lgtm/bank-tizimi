// Telegram WebApp SDK bilan ishlash uchun yordamchi funksiyalar.
// Ilova oddiy brauzerda ochilsa ham ishlaydi (tg = null bo'ladi).

export const tg = typeof window !== 'undefined' && window.Telegram?.WebApp?.initData
  ? window.Telegram.WebApp
  : null

export const isTelegram = Boolean(tg)

export function initTelegram() {
  if (!tg) return
  tg.ready()
  tg.expand()
  try {
    tg.setHeaderColor('#0f172a')
    tg.setBackgroundColor('#0f172a')
    tg.enableClosingConfirmation?.()
    tg.disableVerticalSwipes?.()
  } catch { /* eski Telegram versiyalari */ }
}

export function getTelegramUser() {
  return tg?.initDataUnsafe?.user || null
}

export function haptic(type = 'light') {
  try {
    if (!tg?.HapticFeedback) return
    if (['success', 'error', 'warning'].includes(type)) tg.HapticFeedback.notificationOccurred(type)
    else tg.HapticFeedback.impactOccurred(type)
  } catch { /* ignore */ }
}

export function showAlert(message) {
  if (tg?.showAlert) {
    try { tg.showAlert(message); return } catch { /* fallthrough */ }
  }
  window.alert(message)
}

export function showConfirm(message) {
  return new Promise((resolve) => {
    if (tg?.showConfirm) {
      try { tg.showConfirm(message, (ok) => resolve(ok)); return } catch { /* fallthrough */ }
    }
    resolve(window.confirm(message))
  })
}

// Bot orqali foydalanuvchiga xabar yuborish (Netlify function orqali).
// initData serverda bot tokeni bilan tekshiriladi — soxta so'rovlar rad etiladi.
export async function notifyBot(text) {
  if (!tg) return
  try {
    await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: tg.initData, text })
    })
  } catch { /* xabar yuborilmasa ham ilova ishlashda davom etadi */ }
}
