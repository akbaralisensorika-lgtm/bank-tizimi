import { Delete } from 'lucide-react'
import { haptic } from '../lib/telegram'

export default function PinPad({ value, onChange, length = 4, error }) {
  const press = (d) => {
    haptic('light')
    if (d === 'del') onChange(value.slice(0, -1))
    else if (value.length < length) onChange(value + d)
  }
  return (
    <div>
      <div className={`mb-8 flex justify-center gap-4 ${error ? 'animate-pulse' : ''}`}>
        {Array.from({ length }).map((_, i) => (
          <div key={i} className={`h-4 w-4 rounded-full border-2 ${error ? 'border-red-500 bg-red-500' : i < value.length ? 'border-blue-500 bg-blue-500' : 'border-slate-600'}`} />
        ))}
      </div>
      <div className="mx-auto grid max-w-[280px] grid-cols-3 gap-4">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((d, i) => d === '' ? <div key={i} /> : (
          <button key={i} onClick={() => press(d)}
            className="flex h-16 items-center justify-center rounded-full bg-slate-800 text-2xl font-medium active:bg-slate-700">
            {d === 'del' ? <Delete size={24} /> : d}
          </button>
        ))}
      </div>
    </div>
  )
}
