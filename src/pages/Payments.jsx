import { useState } from 'react'
import { Smartphone, Zap, Flame, Droplets, Wifi, Tv, ShoppingBag, GraduationCap } from 'lucide-react'
import { useBank } from '../store/BankContext'
import { PageTitle, Modal, CardSelect, AmountInput, Field } from '../components/ui'
import { money, uid, monthKey } from '../lib/format'
import { haptic, showAlert } from '../lib/telegram'

export const SERVICES = [
  { id: 'beeline', name: 'Beeline', category: 'mobile', icon: Smartphone, field: 'Telefon raqam', ph: '+998 90 123 45 67' },
  { id: 'ucell', name: 'Ucell', category: 'mobile', icon: Smartphone, field: 'Telefon raqam', ph: '+998 93 123 45 67' },
  { id: 'mobiuz', name: 'Mobiuz', category: 'mobile', icon: Smartphone, field: 'Telefon raqam', ph: '+998 97 123 45 67' },
  { id: 'uztelecom', name: 'Uztelecom', category: 'mobile', icon: Smartphone, field: 'Telefon raqam', ph: '+998 99 123 45 67' },
  { id: 'elektr', name: 'Elektr energiya', category: 'utility', icon: Zap, field: 'Hisob raqami', ph: '1234567' },
  { id: 'gaz', name: 'Tabiiy gaz', category: 'utility', icon: Flame, field: 'Hisob raqami', ph: '1234567' },
  { id: 'suv', name: 'Ichimlik suvi', category: 'utility', icon: Droplets, field: 'Hisob raqami', ph: '1234567' },
  { id: 'internet', name: 'Internet provayder', category: 'internet', icon: Wifi, field: 'Login / shartnoma', ph: 'user123' },
  { id: 'tv', name: 'TV / IPTV', category: 'internet', icon: Tv, field: 'Shartnoma raqami', ph: '000123' },
  { id: 'talim', name: "Ta'lim to'lovi", category: 'other', icon: GraduationCap, field: 'Shartnoma raqami', ph: 'K-2026-001' },
  { id: 'shop', name: 'Onlayn xarid', category: 'shopping', icon: ShoppingBag, field: 'Buyurtma raqami', ph: '#10234' }
]

export default function Payments() {
  const { state, execute, dispatch } = useBank()
  const [svc, setSvc] = useState(null)
  const [account, setAccount] = useState('')
  const [amount, setAmount] = useState('')
  const [cardId, setCardId] = useState(state.cards[0]?.id)
  const [auto, setAuto] = useState(false)
  const [day, setDay] = useState('5')

  const open = (s) => { setSvc(s); setAccount(''); setAmount(''); setAuto(false) }

  const pay = () => {
    const title = `${svc.name}: ${account}`
    const err = execute({ cardId, amount, category: svc.category, title })
    if (err) { haptic('error'); showAlert(err); return }
    if (auto) {
      dispatch({ type: 'ADD_AUTOPAY', item: { id: uid(), title, category: svc.category, amount: Number(amount), cardId, day: Math.min(28, Math.max(1, Number(day) || 1)), active: true, lastRun: monthKey(), runs: 1 } })
    }
    haptic('success')
    showAlert(`To'lov bajarildi: ${money(amount)}${auto ? "\nAvto-to'lov yoqildi ✅" : ''}`)
    setSvc(null)
  }

  const groups = [['mobile', 'Mobil aloqa'], ['utility', 'Kommunal xizmatlar'], ['internet', 'Internet va TV'], ['other', 'Boshqa']]

  return (
    <div>
      <PageTitle>To'lovlar</PageTitle>
      <div className="space-y-5">
        {groups.map(([g, label]) => (
          <section key={g}>
            <h2 className="mb-2 text-sm text-slate-400">{label}</h2>
            <div className="grid grid-cols-3 gap-3">
              {SERVICES.filter(s => g === 'other' ? ['other', 'shopping'].includes(s.category) : s.category === g).map(s => (
                <button key={s.id} onClick={() => open(s)} className="panel flex flex-col items-center gap-2 p-3 text-center text-xs active:bg-slate-700">
                  <s.icon size={24} className="text-blue-400" />{s.name}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <Modal open={!!svc} onClose={() => setSvc(null)} title={svc?.name}>
        {svc && (
          <div className="space-y-4">
            <Field label={svc.field} placeholder={svc.ph} value={account} onChange={e => setAccount(e.target.value)} />
            <AmountInput value={amount} onChange={setAmount} />
            <CardSelect cards={state.cards} value={cardId} onChange={setCardId} />
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" checked={auto} onChange={e => setAuto(e.target.checked)} className="h-5 w-5 accent-blue-600" />
              Har oy avtomatik to'lash
            </label>
            {auto && <Field label="Har oyning qaysi kuni (1–28)" inputMode="numeric" value={day} onChange={e => setDay(e.target.value.replace(/\D/g, '').slice(0, 2))} />}
            <button className="btn-primary" disabled={account.length < 3 || !amount} onClick={pay}>To'lash</button>
          </div>
        )}
      </Modal>
    </div>
  )
}
