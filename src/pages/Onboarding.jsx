import { useEffect, useState } from 'react'
import { Landmark } from 'lucide-react'
import { useBank } from '../store/BankContext'
import PinPad from '../components/PinPad'
import { Field } from '../components/ui'
import { hashPin } from '../lib/pin'
import { haptic, isTelegram } from '../lib/telegram'

export default function Onboarding({ onDone }) {
  const { state, dispatch } = useBank()
  const [step, setStep] = useState(0)
  const [name, setName] = useState(state.user.name)
  const [phone, setPhone] = useState('+998')
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [error, setError] = useState(false)

  const phoneOk = /^\+998\d{9}$/.test(phone.replace(/\s/g, ''))

  useEffect(() => {
    if (step === 2 && pin.length === 4) setStep(3)
  }, [pin, step])

  useEffect(() => {
    if (step !== 3 || pin2.length !== 4) return
    if (pin2 !== pin) {
      haptic('error'); setError(true)
      setTimeout(() => { setPin2(''); setError(false) }, 600)
      return
    }
    hashPin(pin).then(h => {
      haptic('success')
      dispatch({ type: 'REGISTER', user: { name: name.trim(), phone: phone.replace(/\s/g, '') }, pin: h })
      onDone()
    })
  }, [pin2, pin, step, name, phone, dispatch, onDone])

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-10">
      {step === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="mb-6 rounded-3xl bg-blue-600 p-5"><Landmark size={48} /></div>
          <h1 className="mb-2 text-3xl font-bold">Bank Tizimi</h1>
          <p className="mb-10 text-slate-400">
            O'tkazmalar, to'lovlar, omonat va kreditlar — barchasi avtomatlashtirilgan holda bitta ilovada.
            {isTelegram && <><br />Telegram orqali xavfsiz kirish.</>}
          </p>
          <button className="btn-primary" onClick={() => setStep(1)}>Boshlash</button>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-1 flex-col">
          <h2 className="mb-6 text-2xl font-bold">Ro'yxatdan o'tish</h2>
          <div className="space-y-4">
            <Field label="Ism familiya" value={name} onChange={e => setName(e.target.value)} placeholder="Aliyev Vali" />
            <Field label="Telefon raqam" value={phone} inputMode="tel"
              onChange={e => setPhone('+' + e.target.value.replace(/\D/g, '').slice(0, 12))} />
          </div>
          <div className="mt-auto pt-8">
            <button className="btn-primary" disabled={name.trim().length < 2 || !phoneOk} onClick={() => setStep(2)}>Davom etish</button>
          </div>
        </div>
      )}

      {(step === 2 || step === 3) && (
        <div className="flex flex-1 flex-col justify-center">
          <h2 className="mb-2 text-center text-2xl font-bold">{step === 2 ? 'PIN-kod o\'rnating' : 'PIN-kodni takrorlang'}</h2>
          <p className="mb-8 text-center text-sm text-slate-400">{error ? 'PIN-kodlar mos kelmadi' : 'Ilovaga kirish uchun 4 xonali kod'}</p>
          {step === 2 ? <PinPad value={pin} onChange={setPin} /> : <PinPad value={pin2} onChange={setPin2} error={error} />}
        </div>
      )}
    </div>
  )
}
