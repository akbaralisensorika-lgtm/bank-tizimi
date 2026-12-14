import { maskCard, money } from '../lib/format'

export function PageTitle({ children, right }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h1 className="text-xl font-bold">{children}</h1>
      {right}
    </div>
  )
}

export function BankCard({ card, compact }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${card.color} p-5 shadow-lg ${compact ? 'h-32' : 'h-44'} ${card.blocked ? 'grayscale opacity-60' : ''}`}>
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
      <div className="absolute -right-2 bottom-[-40px] h-28 w-28 rounded-full bg-white/5" />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-center justify-between text-sm text-white/80">
          <span>{card.name}</span>
          {card.blocked && <span className="rounded bg-red-500/80 px-2 py-0.5 text-xs text-white">Bloklangan</span>}
        </div>
        <div className="text-2xl font-bold text-white">{money(card.balance, card.currency)}</div>
        <div className="flex justify-between font-mono text-sm text-white/80">
          <span>{maskCard(card.number)}</span>
          <span>{card.expiry}</span>
        </div>
      </div>
    </div>
  )
}

export function CardSelect({ cards, value, onChange, label = 'Kartadan' }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-slate-400">{label}</span>
      <select className="card-input" value={value} onChange={e => onChange(e.target.value)}>
        {cards.map(c => (
          <option key={c.id} value={c.id} disabled={c.blocked}>
            {c.name} •••• {c.number.slice(-4)} — {money(c.balance, c.currency)}{c.blocked ? ' (bloklangan)' : ''}
          </option>
        ))}
      </select>
    </label>
  )
}

export function AmountInput({ value, onChange, label = "Summa (so'm)" }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-slate-400">{label}</span>
      <input className="card-input text-lg" inputMode="numeric" placeholder="0"
        value={value ? Number(value).toLocaleString('ru-RU') : ''}
        onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 12))} />
    </label>
  )
}

export function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-slate-400">{label}</span>
      <input className="card-input" {...props} />
    </label>
  )
}

export function Modal({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl bg-slate-900 p-5 pb-8 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-700" />
        <h2 className="mb-4 text-lg font-bold">{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function Empty({ children }) {
  return <div className="py-8 text-center text-sm text-slate-500">{children}</div>
}
