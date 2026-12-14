import { ArrowDownLeft, ArrowUpRight, Bot } from 'lucide-react'
import { CATEGORIES, formatDate, money } from '../lib/format'

export default function TxItem({ tx }) {
  const cat = CATEGORIES[tx.category] || CATEGORIES.other
  const isIn = tx.type === 'in'
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="rounded-xl p-2.5" style={{ background: cat.color + '25', color: cat.color }}>
        {isIn ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 truncate text-sm font-medium">
          {tx.auto && <Bot size={14} className="shrink-0 text-amber-400" />}
          <span className="truncate">{tx.title}</span>
        </div>
        <div className="text-xs text-slate-500">{cat.label} · {formatDate(tx.date)}</div>
      </div>
      <div className={`whitespace-nowrap text-sm font-semibold ${isIn ? 'text-emerald-400' : 'text-slate-200'}`}>
        {isIn ? '+' : '−'}{money(tx.amount)}
      </div>
    </div>
  )
}
