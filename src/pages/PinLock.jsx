import { useEffect, useState } from 'react'
import { Lock } from 'lucide-react'
import { useBank } from '../store/BankContext'
import PinPad from '../components/PinPad'
import { hashPin } from '../lib/pin'
import { haptic, showConfirm } from '../lib/telegram'

export default function PinLock({ onUnlock }) {
  const { state, dispatch } = useBank()
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const [attempts, setAttempts] = useState(0)

  useEffect(() => {
    if (pin.length !== 4) return
    hashPin(pin).then(h => {
      if (h === state.pin) { haptic('success'); onUnlock() }
      else {
        haptic('error'); setError(true); setAttempts(a => a + 1)
        setTimeout(() => { setPin(''); setError(false) }, 600)
      }
    })
  }, [pin, state.pin, onUnlock])

  const forgot = async () => {
    if (await showConfirm("PIN-kodni tiklash uchun barcha ma'lumotlar o'chiriladi. Davom etasizmi?")) dispatch({ type: 'RESET' })
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="mb-6 flex justify-center"><div className="rounded-full bg-slate-800 p-4"><Lock size={28} className="text-blue-400" /></div></div>
      <h2 className="mb-1 text-center text-xl font-bold">Salom, {state.user.name.split(' ')[0]}!</h2>
      <p className="mb-8 text-center text-sm text-slate-400">
        {error ? "Noto'g'ri PIN-kod" : 'PIN-kodni kiriting'}{attempts >= 3 && ` (${attempts} urinish)`}
      </p>
      <PinPad value={pin} onChange={setPin} error={error} />
      <button onClick={forgot} className="mt-8 text-sm text-slate-500">PIN-kodni unutdingizmi?</button>
    </div>
  )
}
