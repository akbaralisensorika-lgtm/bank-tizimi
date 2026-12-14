import { useState } from 'react'
import { Lock, Unlock, Plus, LogOut, Trash2, Shield, Send, KeyRound } from 'lucide-react'
import { useBank } from '../store/BankContext'
import { PageTitle, BankCard, Modal, Field } from '../components/ui'
import PinPad from '../components/PinPad'
import { uid } from '../lib/format'
import { hashPin } from '../lib/pin'
import { haptic, isTelegram, showAlert, showConfirm, getTelegramUser } from '../lib/telegram'

const COLORS = ['from-violet-600 to-purple-800', 'from-rose-600 to-pink-800', 'from-amber-500 to-orange-700', 'from-slate-600 to-slate-800']

export default function Profile({ onLock }) {
  const { state, dispatch } = useBank()
  const [newCard, setNewCard] = useState(false)
  const [cardName, setCardName] = useState('')
  const [cardType, setCardType] = useState('8600')
  const [pinModal, setPinModal] = useState(false)
  const [newPin, setNewPin] = useState('')
  const tgUser = getTelegramUser()

  const issueCard = () => {
    let num = cardType
    while (num.length < 16) num += Math.floor(Math.random() * 10)
    const exp = new Date(); exp.setFullYear(exp.getFullYear() + 4)
    dispatch({ type: 'ADD_CARD', card: { id: uid(), name: cardName || (cardType === '8600' ? 'Uzcard' : cardType === '9860' ? 'Humo' : 'Visa'), number: num, balance: 0, currency: 'UZS', color: COLORS[state.cards.length % COLORS.length], blocked: false, expiry: `${String(exp.getMonth() + 1).padStart(2, '0')}/${String(exp.getFullYear()).slice(2)}` } })
    haptic('success'); setNewCard(false); setCardName('')
  }

  const changePin = async (v) => {
    setNewPin(v)
    if (v.length === 4) {
      dispatch({ type: 'SET_PIN', pin: await hashPin(v) })
      haptic('success'); setPinModal(false); setNewPin(''); showAlert("PIN-kod o'zgartirildi")
    }
  }

  return (
    <div className="space-y-6">
      <PageTitle>Profil</PageTitle>

      <section className="panel flex items-center gap-4">
        {tgUser?.photo_url
          ? <img src={tgUser.photo_url} alt="" className="h-14 w-14 rounded-full" />
          : <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-xl font-bold">{state.user.name[0]}</div>}
        <div>
          <div className="font-semibold">{state.user.name}</div>
          <div className="text-sm text-slate-400">{state.user.phone}</div>
          {state.user.username && <div className="text-xs text-blue-400">@{state.user.username}</div>}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Kartalarim</h2>
          <button onClick={() => setNewCard(true)} className="flex items-center gap-1 text-sm text-blue-400"><Plus size={16} /> Yangi karta</button>
        </div>
        <div className="space-y-3">
          {state.cards.map(c => (
            <div key={c.id}>
              <BankCard card={c} compact />
              <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <button onClick={() => { dispatch({ type: 'TOGGLE_BLOCK', cardId: c.id }); haptic('warning') }} className="flex items-center justify-center gap-1 rounded-lg bg-slate-800 py-2">
                  {c.blocked ? <><Unlock size={14} /> Blokdan chiqarish</> : <><Lock size={14} /> Bloklash</>}
                </button>
                <button onClick={async () => {
                  if (c.balance > 0) return showAlert("Balansi bo'sh bo'lmagan kartani o'chirib bo'lmaydi")
                  if (state.cards.length === 1) return showAlert('Kamida bitta karta qolishi kerak')
                  if (await showConfirm("Kartani o'chirasizmi?")) dispatch({ type: 'REMOVE_CARD', cardId: c.id })
                }} className="flex items-center justify-center gap-1 rounded-lg bg-slate-800 py-2 text-red-400"><Trash2 size={14} /> O'chirish</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel space-y-1 p-2">
        <button onClick={() => setPinModal(true)} className="flex w-full items-center gap-3 rounded-lg p-3 text-left active:bg-slate-700"><KeyRound size={18} /> PIN-kodni o'zgartirish</button>
        <div className="flex items-center gap-3 p-3 text-sm"><Send size={18} className="text-sky-400" />
          {isTelegram ? 'Telegram bot bildirishnomalari yoqilgan' : 'Telegram orqali oching — bot bildirishnomalari uchun'}
        </div>
        <div className="flex items-center gap-3 p-3 text-sm text-slate-400"><Shield size={18} /> Ma'lumotlar qurilmangizda shifrlangan PIN bilan saqlanadi</div>
        <button onClick={onLock} className="flex w-full items-center gap-3 rounded-lg p-3 text-left active:bg-slate-700"><LogOut size={18} /> Ilovani qulflash</button>
        <button onClick={async () => { if (await showConfirm("Barcha ma'lumotlar o'chiriladi. Ishonchingiz komilmi?")) dispatch({ type: 'RESET' }) }} className="flex w-full items-center gap-3 rounded-lg p-3 text-left text-red-400 active:bg-slate-700"><Trash2 size={18} /> Hisobni o'chirish</button>
      </section>

      <Modal open={newCard} onClose={() => setNewCard(false)} title="Virtual karta ochish">
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-sm">
            {[['8600', 'Uzcard'], ['9860', 'Humo'], ['4169', 'Visa']].map(([k, l]) => (
              <button key={k} onClick={() => setCardType(k)} className={`rounded-lg py-2.5 ${cardType === k ? 'bg-blue-600' : 'bg-slate-800'}`}>{l}</button>
            ))}
          </div>
          <Field label="Karta nomi (ixtiyoriy)" value={cardName} onChange={e => setCardName(e.target.value)} placeholder="Masalan: Xarajatlar" />
          <button className="btn-primary" onClick={issueCard}>Karta ochish</button>
        </div>
      </Modal>

      <Modal open={pinModal} onClose={() => { setPinModal(false); setNewPin('') }} title="Yangi PIN-kod">
        <PinPad value={newPin} onChange={changePin} />
      </Modal>
    </div>
  )
}
