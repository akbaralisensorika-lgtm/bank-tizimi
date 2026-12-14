import { useState } from 'react'
import { PiggyBank, Landmark } from 'lucide-react'
import { useBank } from '../store/BankContext'
import { PageTitle, Modal, CardSelect, AmountInput, Empty } from '../components/ui'
import { annuity, money, uid, monthKey } from '../lib/format'
import { haptic, showAlert, showConfirm, notifyBot } from '../lib/telegram'

const DEPOSIT_PLANS = [
  { id: 'flex', name: 'Flex', rate: 14, months: 6, desc: 'Istalgan vaqtda yopish mumkin' },
  { id: 'jamgarma', name: "Jamg'arma", rate: 18, months: 12, desc: 'Oylik kapitalizatsiya' },
  { id: 'barqaror', name: 'Barqaror', rate: 20, months: 18, desc: 'Eng yuqori foiz' }
]
const LOAN_PLANS = [
  { id: 'mikro', name: 'Mikroqarz', rate: 28, max: 30_000_000 },
  { id: 'istemol', name: "Iste'mol krediti", rate: 24, max: 100_000_000 },
  { id: 'avto', name: 'Avtokredit', rate: 22, max: 300_000_000 }
]

export default function Products() {
  const { state, dispatch } = useBank()
  const [tab, setTab] = useState('deposit')
  const [depPlan, setDepPlan] = useState(null)
  const [loanPlan, setLoanPlan] = useState(null)
  const [amount, setAmount] = useState('')
  const [months, setMonths] = useState('12')
  const [cardId, setCardId] = useState(state.cards[0]?.id)

  const openDeposit = () => {
    const card = state.cards.find(c => c.id === cardId)
    const amt = Number(amount)
    if (amt < 100_000) return showAlert("Minimal omonat summasi 100 000 so'm")
    if (!card || card.blocked || card.balance < amt) return showAlert("Mablag' yetarli emas")
    dispatch({ type: 'OPEN_DEPOSIT', deposit: { id: uid(), name: depPlan.name, rate: depPlan.rate, months: depPlan.months, amount: amt, earned: 0, accruedMonths: 0, start: new Date().toISOString(), cardId } })
    notifyBot(`🏦 Omonat ochildi: *${depPlan.name}* — ${money(amt)}, yillik ${depPlan.rate}%`)
    haptic('success'); setDepPlan(null); setAmount('')
  }

  const takeLoan = () => {
    const amt = Number(amount), m = Number(months)
    if (amt < 1_000_000) return showAlert("Minimal kredit summasi 1 000 000 so'm")
    if (amt > loanPlan.max) return showAlert(`Maksimal summa: ${money(loanPlan.max)}`)
    if (m < 3 || m > 60) return showAlert("Muddat 3–60 oy bo'lishi kerak")
    const monthly = Math.round(annuity(amt, loanPlan.rate, m))
    dispatch({ type: 'TAKE_LOAN', loan: { id: uid(), name: loanPlan.name, rate: loanPlan.rate, months: m, amount: amt, remaining: amt, monthly, paidMonths: 0, day: Math.min(28, new Date().getDate()), start: new Date().toISOString(), lastPaid: null, cardId, closed: false } })
    notifyBot(`💳 Kredit rasmiylashtirildi: *${loanPlan.name}* — ${money(amt)}\nOylik to'lov: ${money(monthly)} × ${m} oy`)
    haptic('success'); setLoanPlan(null); setAmount('')
  }

  const payLoanNow = async (loan) => {
    const interest = loan.remaining * loan.rate / 100 / 12
    const pay = Math.round(Math.min(loan.monthly, loan.remaining + interest))
    const card = state.cards.find(c => c.id === loan.cardId)
    if (!card || card.balance < pay) return showAlert("Mablag' yetarli emas")
    if (!(await showConfirm(`${money(pay)} to'lansinmi?`))) return
    dispatch({ type: 'LOAN_PAYMENT', id: loan.id, amount: pay, principalPart: pay - interest })
    haptic('success')
  }

  const payLoanFull = async (loan) => {
    const total = Math.round(loan.remaining)
    const card = state.cards.find(c => c.id === loan.cardId)
    if (!card || card.balance < total) return showAlert(`Muddatidan oldin yopish uchun ${money(total)} kerak`)
    if (!(await showConfirm(`Kreditni to'liq yopish: ${money(total)}. Tasdiqlaysizmi?`))) return
    dispatch({ type: 'LOAN_PAYMENT', id: loan.id, amount: total, principalPart: total })
    haptic('success')
  }

  const depPreview = depPlan && Number(amount) > 0 ? Number(amount) * (Math.pow(1 + depPlan.rate / 100 / 12, depPlan.months) - 1) : 0
  const loanMonthly = loanPlan && Number(amount) > 0 && Number(months) > 0 ? annuity(Number(amount), loanPlan.rate, Number(months)) : 0

  return (
    <div>
      <PageTitle>Omonat va kreditlar</PageTitle>
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-800 p-1 text-sm">
        {[['deposit', 'Omonatlar'], ['loan', 'Kreditlar']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg py-2 ${tab === k ? 'bg-blue-600 font-semibold' : 'text-slate-400'}`}>{l}</button>
        ))}
      </div>

      {tab === 'deposit' ? (
        <div className="space-y-5">
          <section>
            <h2 className="mb-2 font-semibold">Mening omonatlarim</h2>
            {state.deposits.length === 0 ? <div className="panel"><Empty>Faol omonat yo'q</Empty></div> : state.deposits.map(d => {
              const end = new Date(d.start); end.setMonth(end.getMonth() + d.months)
              return (
                <div key={d.id} className="panel mb-2">
                  <div className="flex justify-between"><b>{d.name}</b><span className="text-emerald-400">{d.rate}%</span></div>
                  <div className="mt-1 text-2xl font-bold">{money(d.amount + d.earned)}</div>
                  <div className="text-xs text-slate-400">Foiz daromadi: +{money(d.earned)} · {d.accruedMonths}/{d.months} oy · Tugash: {end.toLocaleDateString('uz-UZ')}</div>
                  <button className="mt-3 w-full rounded-lg bg-slate-700 py-2 text-sm" onClick={async () => { if (await showConfirm(`Omonatni yopib ${money(d.amount + d.earned)} kartaga qaytarilsinmi?`)) dispatch({ type: 'CLOSE_DEPOSIT', id: d.id }) }}>Yopish</button>
                </div>
              )
            })}
          </section>
          <section>
            <h2 className="mb-2 font-semibold">Yangi omonat ochish</h2>
            <div className="space-y-2">
              {DEPOSIT_PLANS.map(p => (
                <button key={p.id} onClick={() => { setDepPlan(p); setAmount('') }} className="panel flex w-full items-center gap-3 text-left">
                  <PiggyBank className="text-emerald-400" />
                  <div className="flex-1"><div className="font-medium">{p.name}</div><div className="text-xs text-slate-400">{p.months} oy · {p.desc}</div></div>
                  <div className="text-lg font-bold text-emerald-400">{p.rate}%</div>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          <section>
            <h2 className="mb-2 font-semibold">Mening kreditlarim</h2>
            {state.loans.length === 0 ? <div className="panel"><Empty>Faol kredit yo'q</Empty></div> : state.loans.map(l => (
              <div key={l.id} className={`panel mb-2 ${l.closed ? 'opacity-60' : ''}`}>
                <div className="flex justify-between"><b>{l.name}</b><span className="text-sm text-slate-400">{l.rate}% · {l.months} oy</span></div>
                {l.closed ? <div className="mt-1 text-emerald-400">✅ To'liq yopilgan</div> : (
                  <>
                    <div className="mt-1 text-sm text-slate-400">Qolgan asosiy qarz</div>
                    <div className="text-2xl font-bold">{money(l.remaining)}</div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-700"><div className="h-full bg-blue-500" style={{ width: `${Math.round((1 - l.remaining / l.amount) * 100)}%` }} /></div>
                    <div className="mt-2 text-xs text-slate-400">Oylik: {money(l.monthly)} · Har oy {l.day}-kuni avtomatik · To'langan: {l.paidMonths} oy{l.lastPaid === monthKey() && ' · Bu oy to\'langan ✅'}</div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                      <button className="rounded-lg bg-slate-700 py-2" disabled={l.lastPaid === monthKey()} onClick={() => payLoanNow(l)}>Oylikni to'lash</button>
                      <button className="rounded-lg bg-blue-600 py-2" onClick={() => payLoanFull(l)}>To'liq yopish</button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </section>
          <section>
            <h2 className="mb-2 font-semibold">Kredit olish</h2>
            <div className="space-y-2">
              {LOAN_PLANS.map(p => (
                <button key={p.id} onClick={() => { setLoanPlan(p); setAmount(''); setMonths('12') }} className="panel flex w-full items-center gap-3 text-left">
                  <Landmark className="text-blue-400" />
                  <div className="flex-1"><div className="font-medium">{p.name}</div><div className="text-xs text-slate-400">{money(p.max)} gacha</div></div>
                  <div className="text-lg font-bold text-blue-400">{p.rate}%</div>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      <Modal open={!!depPlan} onClose={() => setDepPlan(null)} title={`Omonat: ${depPlan?.name}`}>
        {depPlan && (
          <div className="space-y-4">
            <AmountInput value={amount} onChange={setAmount} />
            <CardSelect cards={state.cards} value={cardId} onChange={setCardId} />
            <div className="panel space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-slate-400">Muddat / foiz</span><span>{depPlan.months} oy · {depPlan.rate}%</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Taxminiy daromad</span><span className="text-emerald-400">+{money(depPreview)}</span></div>
              <div className="flex justify-between font-semibold"><span>Muddat oxirida</span><span>{money(Number(amount || 0) + depPreview)}</span></div>
            </div>
            <button className="btn-primary" disabled={!amount} onClick={openDeposit}>Omonat ochish</button>
          </div>
        )}
      </Modal>

      <Modal open={!!loanPlan} onClose={() => setLoanPlan(null)} title={loanPlan?.name}>
        {loanPlan && (
          <div className="space-y-4">
            <AmountInput value={amount} onChange={setAmount} />
            <label className="block">
              <span className="mb-1 block text-sm text-slate-400">Muddat: {months} oy</span>
              <input type="range" min="3" max="60" value={months} onChange={e => setMonths(e.target.value)} className="w-full accent-blue-600" />
            </label>
            <CardSelect cards={state.cards} value={cardId} onChange={setCardId} label="Qaysi kartaga" />
            <div className="panel space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-slate-400">Oylik to'lov</span><span className="font-semibold">{money(loanMonthly)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Jami to'lanadi</span><span>{money(loanMonthly * Number(months))}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Ortiqcha to'lov</span><span className="text-red-400">{money(loanMonthly * Number(months) - Number(amount || 0))}</span></div>
            </div>
            <p className="text-xs text-slate-500">Oylik to'lov har oy avtomatik ravishda tanlangan kartadan yechiladi.</p>
            <button className="btn-primary" disabled={!amount} onClick={takeLoan}>Kredit olish</button>
          </div>
        )}
      </Modal>
    </div>
  )
}
