export function money(amount, currency = 'UZS') {
  const n = Math.round(Number(amount) || 0)
  const s = n.toLocaleString('ru-RU').replace(/,/g, ' ')
  return currency === 'USD' ? `$${s}` : `${s} so'm`
}

export function maskCard(number) {
  const digits = String(number).replace(/\D/g, '')
  return `${digits.slice(0, 4)} •••• •••• ${digits.slice(-4)}`
}

export function formatCardInput(value) {
  return value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function formatDate(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

// Annuitet kredit oylik to'lovi
export function annuity(principal, yearRate, months) {
  const r = yearRate / 100 / 12
  if (!r) return principal / months
  return principal * r / (1 - Math.pow(1 + r, -months))
}

export const CATEGORIES = {
  transfer: { label: "O'tkazma", color: '#3b82f6' },
  mobile: { label: 'Mobil aloqa', color: '#8b5cf6' },
  utility: { label: 'Kommunal', color: '#f59e0b' },
  internet: { label: 'Internet', color: '#06b6d4' },
  shopping: { label: 'Xaridlar', color: '#ec4899' },
  loan: { label: 'Kredit', color: '#ef4444' },
  deposit: { label: 'Omonat', color: '#10b981' },
  income: { label: 'Tushum', color: '#22c55e' },
  other: { label: 'Boshqa', color: '#64748b' }
}
