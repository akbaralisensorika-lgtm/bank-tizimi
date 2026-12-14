import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, Receipt, Bot, PiggyBank, Plus, Bell, Eye, EyeOff, X } from 'lucide-react'
import { useBank } from '../store/BankContext'
import { BankCard, Modal, CardSelect, AmountInput } from '../components/ui'
import TxItem from '../components/TxItem'
import { money } from '../lib/format'
import { haptic } from '../lib/telegram'

const actions = [
  { to: '/transfer', icon: ArrowLeftRight, label: "O'tkazma", color: 'bg-blue-600' },
  { to: '/payments', icon: Receipt, label: "To'lovlar", color: 'bg-violet-600' },
  { to: '/automation', icon: Bot, label: 'Avto', color: 'bg-amber-600' },
  { to: '/products', icon: PiggyBank, label: 'Omonat/Kredit', color: 'bg-emerald-600' }
]

export default function Home() {
  const { state, dispatch, totalBalance, notifications, clearNotifications } = useBank()
  const [hidden, setHidden] = useState(false)
  const [topup, setTopup] = useState(false)
  const [cardId, setCardId] = useState(state.cards[0]?.id)
  const [amount, setAmount] = useState('')
  const [showNotif, setShowNotif] = useState(false)

  const now = new Date()
  const thisMonth = state.transactions.filter(t => {
    const d = new Date(t.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const income = thisMonth.filter(t => t.type === 'in').reduce((s, t) => s + t.amount, 0)
  const expense = thisMonth.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0)
  const activeAuto = state.autopayments.filter(a => a.active).length

  const doTopup = () => {
    if (!amount || Number(amount) < 1000) return
    dispatch({ type: 'TOPUP', cardId, amount: Number(amount) })
    haptic('success'); setTopup(false); setAmount('')
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">Xush kelibsiz,</p>
          <h1 className="text-xl font-bold">{state.user.name}</h1>
        </div>
        <button onClick={() => setShowNotif(true)} className="relative rounded-full bg-slate-800 p-2.5">
          <Bell size={20} />
          {notifications.length > 0 && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px]">{notifications.length}</span>}
        </button>
      </header>

      <section className="panel">
        <div className="flex items-center justify-between text-sm text-slate-400">
          <span>Umumiy balans</span>
          <button onClick={() => setHidden(h => !h)}>{hidden ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>
        <div className="mt-1 text-3xl font-bold">{hidden ? '••••••' : money(totalBalance)}</div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-emerald-500/10 p-2.5"><span className="text-slate-400">Kirim (oy)</span><div className="font-semibold text-emerald-400">+{money(income)}</div></div>
          <div className="rounded-xl bg-red-500/10 p-2.5"><span className="text-slate-400">Chiqim (oy)</span><div className="font-semibold text-red-400">−{money(expense)}</div></div>
        </div>
      </section>

      <section className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
        {state.cards.map(c => <div key={c.id} className="w-[85%] shrink-0 snap-center"><BankCard card={c} /></div>)}
        <button onClick={() => setTopup(true)} className="flex w-[40%] shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-700 text-slate-400">
          <Plus /> <span className="text-sm">To'ldirish</span>
        </button>
      </section>

      <section className="grid grid-cols-4 gap-3">
        {actions.map(({ to, icon: Icon, label, color }) => (
          <Link key={to} to={to} className="flex flex-col items-center gap-1.5 text-center text-xs">
            <div className={`rounded-2xl ${color} p-3.5`}><Icon size={22} /></div>{label}
          </Link>
        ))}
      </section>

      {activeAuto > 0 && (
        <Link to="/automation" className="panel flex items-center gap-3">
          <Bot className="text-amber-400" />
          <div className="text-sm"><b>{activeAuto} ta</b> avto-to'lov faol. Har oy o'z vaqtida bajariladi.</div>
        </Link>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">So'nggi amallar</h2>
          <Link to="/history" className="text-sm text-blue-400">Barchasi</Link>
        </div>
        <div className="panel divide-y divide-slate-700/50 py-1">
          {state.transactions.slice(0, 5).map(t => <TxItem key={t.id} tx={t} />)}
        </div>
      </section>

      <Modal open={topup} onClose={() => setTopup(false)} title="Kartani to'ldirish">
        <div className="space-y-4">
          <CardSelect cards={state.cards} value={cardId} onChange={setCardId} label="Karta" />
          <AmountInput value={amount} onChange={setAmount} />
          <div className="flex gap-2">
            {[100000, 500000, 1000000].map(v => <button key={v} onClick={() => setAmount(String(v))} className="flex-1 rounded-lg bg-slate-800 py-2 text-xs">{money(v)}</button>)}
          </div>
          <button className="btn-primary" disabled={!amount || Number(amount) < 1000} onClick={doTopup}>To'ldirish</button>
        </div>
      </Modal>

      <Modal open={showNotif} onClose={() => setShowNotif(false)} title="Bildirishnomalar">
        {notifications.length === 0 ? <p className="text-sm text-slate-500">Yangi bildirishnoma yo'q</p> : (
          <>
            <ul className="space-y-2">{notifications.map(n => <li key={n.id} className="rounded-xl bg-slate-800 p-3 text-sm">{n.text}</li>)}</ul>
            <button onClick={() => { clearNotifications(); setShowNotif(false) }} className="mt-4 flex w-full items-center justify-center gap-1 text-sm text-slate-400"><X size={16} /> Tozalash</button>
          </>
        )}
      </Modal>
    </div>
  )
}
