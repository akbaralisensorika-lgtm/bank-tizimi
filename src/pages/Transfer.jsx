import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useBank } from '../store/BankContext'
import { PageTitle, CardSelect, AmountInput, Field } from '../components/ui'
import { formatCardInput, money, uid, monthKey } from '../lib/format'
import { haptic, showAlert, showConfirm } from '../lib/telegram'

const FEE_RATE = 0.005 // boshqa kartaga o'tkazma komissiyasi 0.5%

function cardBrand(num) {
  if (num.startsWith('8600') || num.startsWith('5614')) return 'Uzcard'
  if (num.startsWith('9860')) return 'Humo'
  if (num.startsWith('4')) return 'Visa'
  if (num.startsWith('5')) return 'Mastercard'
  return null
}

// Luhn algoritmi — karta raqami to'g'riligini tekshirish
function luhn(num) {
  let sum = 0
  for (let i = 0; i < num.length; i++) {
    let d = Number(num[num.length - 1 - i])
    if (i % 2) { d *= 2; if (d > 9) d -= 9 }
    sum += d
  }
  return sum % 10 === 0
}

export default function Transfer() {
  const { state, execute, dispatch } = useBank()
  const [mode, setMode] = useState('other')
  const [from, setFrom] = useState(state.cards[0]?.id)
  const [to, setTo] = useState(state.cards[1]?.id || '')
  const [cardNum, setCardNum] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [makeAuto, setMakeAuto] = useState(false)
  const [autoDay, setAutoDay] = useState(String(new Date().getDate()))
  const [done, setDone] = useState(null)

  const digits = cardNum.replace(/\D/g, '')
  const brand = cardBrand(digits)
  const own = mode === 'own'
  const fee = own ? 0 : Math.round(Number(amount || 0) * FEE_RATE)
  const recipientOk = own ? (to && to !== from) : (digits.length === 16 && brand)

  const submit = async () => {
    if (!own && !luhn(digits) && !(await showConfirm("Karta raqami Luhn tekshiruvidan o'tmadi. Baribir davom etasizmi?"))) return
    const title = own ? "O'z kartalararo o'tkazma" : `O'tkazma → ${brand} •••• ${digits.slice(-4)}${note ? ` (${note})` : ''}`
    if (!(await showConfirm(`${title}\nSumma: ${money(amount)}${fee ? `\nKomissiya: ${money(fee)}` : ''}\n\nTasdiqlaysizmi?`))) return
    const err = execute({ cardId: from, amount, fee, category: 'transfer', title, toCardId: own ? to : undefined })
    if (err) { haptic('error'); showAlert(err); return }
    if (makeAuto && !own) {
      dispatch({ type: 'ADD_AUTOPAY', item: { id: uid(), title: `O'tkazma •••• ${digits.slice(-4)}${note ? ` (${note})` : ''}`, category: 'transfer', amount: Number(amount) + fee, cardId: from, day: Math.min(28, Math.max(1, Number(autoDay) || 1)), active: true, lastRun: monthKey(), runs: 1 } })
    }
    haptic('success')
    setDone({ title, amount: Number(amount), fee })
    setAmount(''); setCardNum(''); setNote(''); setMakeAuto(false)
  }

  if (done) return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <CheckCircle2 size={72} className="mb-4 text-emerald-400" />
      <h2 className="text-2xl font-bold">Muvaffaqiyatli!</h2>
      <p className="mt-2 text-slate-400">{done.title}</p>
      <p className="mt-4 text-3xl font-bold">{money(done.amount)}</p>
      {done.fee > 0 && <p className="text-sm text-slate-500">Komissiya: {money(done.fee)}</p>}
      <button className="btn-primary mt-10" onClick={() => setDone(null)}>Yangi o'tkazma</button>
    </div>
  )

  return (
    <div>
      <PageTitle>O'tkazmalar</PageTitle>
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-800 p-1 text-sm">
        {[['other', 'Boshqa kartaga'], ['own', "O'z kartalarim"]].map(([k, l]) => (
          <button key={k} onClick={() => setMode(k)} className={`rounded-lg py-2 ${mode === k ? 'bg-blue-600 font-semibold' : 'text-slate-400'}`}>{l}</button>
        ))}
      </div>

      <div className="space-y-4">
        <CardSelect cards={state.cards} value={from} onChange={setFrom} />

        {own ? (
          <CardSelect cards={state.cards.filter(c => c.id !== from)} value={to} onChange={setTo} label="Kartaga" />
        ) : (
          <div>
            <Field label="Qabul qiluvchi karta raqami" inputMode="numeric" placeholder="8600 0000 0000 0000"
              value={cardNum} onChange={e => setCardNum(formatCardInput(e.target.value))} />
            {digits.length >= 4 && <p className={`mt-1 text-xs ${brand ? 'text-blue-400' : 'text-red-400'}`}>{brand || "Noma'lum karta turi"}</p>}
          </div>
        )}

        <AmountInput value={amount} onChange={setAmount} />
        {!own && <Field label="Izoh (ixtiyoriy)" value={note} maxLength={40} onChange={e => setNote(e.target.value)} placeholder="Masalan: ijara haqi" />}

        {!own && (
          <div className="panel space-y-3">
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" checked={makeAuto} onChange={e => setMakeAuto(e.target.checked)} className="h-5 w-5 accent-blue-600" />
              Har oy avtomatik takrorlash
            </label>
            {makeAuto && <Field label="Har oyning qaysi kuni (1–28)" inputMode="numeric" value={autoDay} onChange={e => setAutoDay(e.target.value.replace(/\D/g, '').slice(0, 2))} />}
          </div>
        )}

        {Number(amount) > 0 && (
          <div className="panel space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-slate-400">Summa</span><span>{money(amount)}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Komissiya {own ? '' : '(0.5%)'}</span><span>{money(fee)}</span></div>
            <div className="flex justify-between font-semibold"><span>Jami</span><span>{money(Number(amount) + fee)}</span></div>
          </div>
        )}

        <button className="btn-primary" disabled={!recipientOk || !amount} onClick={submit}>O'tkazish</button>
      </div>
    </div>
  )
}
