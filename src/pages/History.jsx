import { useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { useBank } from '../store/BankContext'
import { PageTitle, Empty } from '../components/ui'
import TxItem from '../components/TxItem'
import { CATEGORIES, money } from '../lib/format'

export default function History() {
  const { state } = useBank()
  const [type, setType] = useState('all')
  const [cardId, setCardId] = useState('all')
  const [q, setQ] = useState('')

  const list = useMemo(() => state.transactions.filter(t =>
    (type === 'all' || (type === 'auto' ? t.auto : t.type === type)) &&
    (cardId === 'all' || t.cardId === cardId) &&
    (!q || t.title.toLowerCase().includes(q.toLowerCase()))
  ), [state.transactions, type, cardId, q])

  // Kategoriyalar bo'yicha chiqimlar statistikasi
  const stats = useMemo(() => {
    const m = {}
    list.filter(t => t.type === 'out').forEach(t => { m[t.category] = (m[t.category] || 0) + t.amount })
    const total = Object.values(m).reduce((a, b) => a + b, 0)
    return { total, items: Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, v, pct: total ? v / total * 100 : 0 })) }
  }, [list])

  const exportCsv = () => {
    const rows = [['Sana', 'Turi', 'Kategoriya', 'Tavsif', 'Summa'], ...list.map(t => [t.date, t.type === 'in' ? 'Kirim' : 'Chiqim', CATEGORIES[t.category]?.label || t.category, `"${t.title.replace(/"/g, '""')}"`, t.amount])]
    const blob = new Blob(['﻿' + rows.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = `tranzaksiyalar-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div>
      <PageTitle right={<button onClick={exportCsv} className="flex items-center gap-1 text-sm text-blue-400"><Download size={16} /> CSV</button>}>Tarix</PageTitle>

      <div className="relative mb-3">
        <Search size={18} className="absolute left-3 top-3.5 text-slate-500" />
        <input className="card-input pl-10" placeholder="Qidirish..." value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <div className="mb-3 flex gap-2 overflow-x-auto text-sm">
        {[['all', 'Barchasi'], ['in', 'Kirim'], ['out', 'Chiqim'], ['auto', 'Avtomatik']].map(([k, l]) => (
          <button key={k} onClick={() => setType(k)} className={`whitespace-nowrap rounded-full px-4 py-1.5 ${type === k ? 'bg-blue-600' : 'bg-slate-800 text-slate-400'}`}>{l}</button>
        ))}
        <select value={cardId} onChange={e => setCardId(e.target.value)} className="rounded-full bg-slate-800 px-3 text-slate-300 outline-none">
          <option value="all">Barcha kartalar</option>
          {state.cards.map(c => <option key={c.id} value={c.id}>•••• {c.number.slice(-4)}</option>)}
        </select>
      </div>

      {stats.total > 0 && (
        <div className="panel mb-4">
          <div className="mb-2 text-sm text-slate-400">Chiqimlar tarkibi · {money(stats.total)}</div>
          <div className="mb-3 flex h-3 overflow-hidden rounded-full">
            {stats.items.map(s => <div key={s.k} style={{ width: `${s.pct}%`, background: (CATEGORIES[s.k] || CATEGORIES.other).color }} />)}
          </div>
          <div className="grid grid-cols-2 gap-1 text-xs">
            {stats.items.map(s => (
              <div key={s.k} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: (CATEGORIES[s.k] || CATEGORIES.other).color }} />
                <span className="text-slate-400">{(CATEGORIES[s.k] || CATEGORIES.other).label}</span>
                <span className="ml-auto">{Math.round(s.pct)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="panel divide-y divide-slate-700/50 py-1">
        {list.length === 0 ? <Empty>Amallar topilmadi</Empty> : list.map(t => <TxItem key={t.id} tx={t} />)}
      </div>
    </div>
  )
}
