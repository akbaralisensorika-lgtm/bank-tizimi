import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Trash2, Target, CalendarClock, Play, Pause } from 'lucide-react'
import { useBank } from '../store/BankContext'
import { PageTitle, Modal, CardSelect, AmountInput, Field, Empty } from '../components/ui'
import { SERVICES } from './Payments'
import { CATEGORIES, money, uid, monthKey } from '../lib/format'
import { haptic, showConfirm } from '../lib/telegram'

function nextRunText(day, lastRun) {
  const now = new Date()
  const mk = monthKey(now)
  const d = lastRun === mk || now.getDate() > day
    ? new Date(now.getFullYear(), now.getMonth() + 1, day)
    : new Date(now.getFullYear(), now.getMonth(), day)
  return d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export default function Automation() {
  const { state, dispatch } = useBank()
  const [addAuto, setAddAuto] = useState(false)
  const [addGoal, setAddGoal] = useState(false)
  const [form, setForm] = useState({})
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v?.target ? v.target.value : v }))

  const monthlyAuto = state.autopayments.filter(a => a.active).reduce((s, a) => s + a.amount, 0)
  const monthlyLoans = state.loans.filter(l => !l.closed).reduce((s, l) => s + l.monthly, 0)
  const monthlyGoals = state.savingGoals.filter(g => g.saved < g.target).reduce((s, g) => s + (g.monthly || 0), 0)

  const openAuto = () => { setForm({ service: SERVICES[0].id, account: '', amount: '', cardId: state.cards[0]?.id, day: '5' }); setAddAuto(true) }
  const openGoal = () => { setForm({ title: '', target: '', monthly: '', cardId: state.cards[0]?.id }); setAddGoal(true) }

  const saveAuto = () => {
    const svc = SERVICES.find(s => s.id === form.service)
    dispatch({ type: 'ADD_AUTOPAY', item: { id: uid(), title: `${svc.name}: ${form.account}`, category: svc.category, amount: Number(form.amount), cardId: form.cardId, day: Math.min(28, Math.max(1, Number(form.day) || 1)), active: true, lastRun: null, runs: 0 } })
    haptic('success'); setAddAuto(false)
  }
  const saveGoal = () => {
    dispatch({ type: 'ADD_GOAL', goal: { id: uid(), title: form.title, target: Number(form.target), monthly: Number(form.monthly) || 0, cardId: form.cardId, saved: 0, lastRun: null } })
    haptic('success'); setAddGoal(false)
  }

  return (
    <div className="space-y-6">
      <PageTitle>Avtomatlashtirish</PageTitle>

      <section className="panel">
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-400"><CalendarClock size={16} /> Oylik avtomatik chiqimlar</div>
        <div className="text-2xl font-bold">{money(monthlyAuto + monthlyLoans + monthlyGoals)}</div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-lg bg-slate-900/60 p-2"><div className="text-slate-500">To'lovlar</div>{money(monthlyAuto)}</div>
          <div className="rounded-lg bg-slate-900/60 p-2"><div className="text-slate-500">Kreditlar</div>{money(monthlyLoans)}</div>
          <div className="rounded-lg bg-slate-900/60 p-2"><div className="text-slate-500">Jamg'arma</div>{money(monthlyGoals)}</div>
        </div>
        <p className="mt-3 text-xs text-slate-500">Tizim ilova ochilganda va har daqiqada rejani tekshiradi: belgilangan kun kelganda to'lov yechiladi, omonat foizi qo'shiladi, kredit to'lovi amalga oshiriladi va Telegram botga xabar yuboriladi.</p>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Avto-to'lovlar</h2>
          <button onClick={openAuto} className="flex items-center gap-1 text-sm text-blue-400"><Plus size={16} /> Qo'shish</button>
        </div>
        {state.autopayments.length === 0 ? <div className="panel"><Empty>Avto-to'lov yo'q. Kommunal, mobil yoki o'tkazmalarni har oy avtomatik to'lang.</Empty></div> : (
          <div className="space-y-2">
            {state.autopayments.map(a => {
              const card = state.cards.find(c => c.id === a.cardId)
              return (
                <div key={a.id} className={`panel flex items-center gap-3 ${a.active ? '' : 'opacity-50'}`}>
                  <div className="h-10 w-1.5 rounded-full" style={{ background: (CATEGORIES[a.category] || CATEGORIES.other).color }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{a.title}</div>
                    <div className="text-xs text-slate-500">
                      Har oy {a.day}-kuni · •••• {card?.number.slice(-4) || '—'}
                      {a.active && <> · Keyingi: {nextRunText(a.day, a.lastRun)}</>}
                    </div>
                    {a.lastFail && a.lastFail !== a.lastRun && <div className="text-xs text-red-400">Oxirgi urinish bajarilmadi</div>}
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">{money(a.amount)}</div>
                    <div className="mt-1 flex justify-end gap-2">
                      <button onClick={() => dispatch({ type: 'TOGGLE_AUTOPAY', id: a.id })} className="text-slate-400">{a.active ? <Pause size={16} /> : <Play size={16} />}</button>
                      <button onClick={async () => { if (await showConfirm("Avto-to'lovni o'chirasizmi?")) dispatch({ type: 'REMOVE_AUTOPAY', id: a.id }) }} className="text-red-400"><Trash2 size={16} /></button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Jamg'arma maqsadlari</h2>
          <button onClick={openGoal} className="flex items-center gap-1 text-sm text-blue-400"><Plus size={16} /> Qo'shish</button>
        </div>
        {state.savingGoals.length === 0 ? <div className="panel"><Empty>Maqsad qo'ying — tizim har oy avtomatik pul ajratadi.</Empty></div> : (
          <div className="space-y-2">
            {state.savingGoals.map(g => {
              const pct = Math.min(100, Math.round(g.saved / g.target * 100))
              return (
                <div key={g.id} className="panel">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-medium"><Target size={18} className="text-emerald-400" />{g.title}</div>
                    <button onClick={async () => { if (await showConfirm("Maqsadni o'chirasizmi? Yig'ilgan mablag' asosiy kartaga qaytariladi.")) dispatch({ type: 'REMOVE_GOAL', id: g.id }) }} className="text-red-400"><Trash2 size={16} /></button>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-700"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} /></div>
                  <div className="mt-2 flex justify-between text-xs text-slate-400">
                    <span>{money(g.saved)} / {money(g.target)} ({pct}%)</span>
                    {g.monthly > 0 && <span>Oyiga {money(g.monthly)}</span>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <Link to="/products" className="panel block text-sm text-slate-300">🏦 Omonat foizlari va kredit to'lovlari ham avtomatik hisoblanadi → <span className="text-blue-400">Omonat/Kredit</span></Link>

      <Modal open={addAuto} onClose={() => setAddAuto(false)} title="Yangi avto-to'lov">
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm text-slate-400">Xizmat</span>
            <select className="card-input" value={form.service} onChange={set('service')}>
              {SERVICES.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <Field label={SERVICES.find(s => s.id === form.service)?.field || 'Hisob'} value={form.account || ''} onChange={set('account')} />
          <AmountInput value={form.amount} onChange={set('amount')} />
          <CardSelect cards={state.cards} value={form.cardId} onChange={set('cardId')} />
          <Field label="Har oyning qaysi kuni (1–28)" inputMode="numeric" value={form.day || ''} onChange={e => set('day')(e.target.value.replace(/\D/g, '').slice(0, 2))} />
          <button className="btn-primary" disabled={!form.account || Number(form.amount) < 1000} onClick={saveAuto}>Saqlash</button>
        </div>
      </Modal>

      <Modal open={addGoal} onClose={() => setAddGoal(false)} title="Jamg'arma maqsadi">
        <div className="space-y-4">
          <Field label="Maqsad nomi" placeholder="Masalan: Yangi noutbuk" value={form.title || ''} onChange={set('title')} />
          <AmountInput label="Maqsad summasi" value={form.target} onChange={set('target')} />
          <AmountInput label="Oylik avto-ajratma" value={form.monthly} onChange={set('monthly')} />
          <CardSelect cards={state.cards} value={form.cardId} onChange={set('cardId')} />
          <button className="btn-primary" disabled={!form.title || Number(form.target) < 1000} onClick={saveGoal}>Yaratish</button>
        </div>
      </Modal>
    </div>
  )
}
