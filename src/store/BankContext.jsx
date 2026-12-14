import { createContext, useContext, useEffect, useReducer, useRef, useState } from 'react'
import { getTelegramUser, notifyBot } from '../lib/telegram'
import { uid, monthKey, money, annuity } from '../lib/format'

const BankContext = createContext(null)

// Har bir Telegram foydalanuvchisi uchun alohida saqlash kaliti
function storageKey() {
  const u = getTelegramUser()
  return `bank-tizimi:${u?.id || 'guest'}`
}

function randomCard(prefix) {
  let s = prefix
  while (s.length < 16) s += Math.floor(Math.random() * 10)
  return s
}

function initialState() {
  const u = getTelegramUser()
  const now = new Date().toISOString()
  const c1 = { id: uid(), name: 'Uzcard Asosiy', number: randomCard('8600'), balance: 5_000_000, currency: 'UZS', color: 'from-blue-600 to-indigo-700', blocked: false, expiry: '12/29' }
  const c2 = { id: uid(), name: 'Humo', number: randomCard('9860'), balance: 1_250_000, currency: 'UZS', color: 'from-emerald-600 to-teal-700', blocked: false, expiry: '08/28' }
  return {
    registered: false,
    user: {
      name: u ? [u.first_name, u.last_name].filter(Boolean).join(' ') : '',
      phone: '',
      tgId: u?.id || null,
      username: u?.username || ''
    },
    pin: null,
    cards: [c1, c2],
    transactions: [
      { id: uid(), date: now, type: 'in', amount: 5_000_000, category: 'income', title: "Boshlang'ich balans", cardId: c1.id },
      { id: uid(), date: now, type: 'in', amount: 1_250_000, category: 'income', title: "Boshlang'ich balans", cardId: c2.id }
    ],
    autopayments: [],
    deposits: [],
    loans: [],
    savingGoals: []
  }
}

function load() {
  try {
    const raw = localStorage.getItem(storageKey())
    if (raw) return { ...initialState(), ...JSON.parse(raw) }
  } catch { /* buzilgan ma'lumot */ }
  return initialState()
}

function addTx(state, tx) {
  return [{ id: uid(), date: new Date().toISOString(), ...tx }, ...state.transactions].slice(0, 500)
}

function changeBalance(cards, cardId, delta) {
  return cards.map(c => c.id === cardId ? { ...c, balance: c.balance + delta } : c)
}

function reducer(state, action) {
  switch (action.type) {
    case 'REGISTER':
      return { ...state, registered: true, user: { ...state.user, ...action.user }, pin: action.pin }
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.user } }
    case 'SET_PIN':
      return { ...state, pin: action.pin }

    case 'ADD_CARD':
      return { ...state, cards: [...state.cards, action.card] }
    case 'TOGGLE_BLOCK':
      return { ...state, cards: state.cards.map(c => c.id === action.cardId ? { ...c, blocked: !c.blocked } : c) }
    case 'REMOVE_CARD':
      return { ...state, cards: state.cards.filter(c => c.id !== action.cardId) }

    case 'TOPUP':
      return {
        ...state,
        cards: changeBalance(state.cards, action.cardId, action.amount),
        transactions: addTx(state, { type: 'in', amount: action.amount, category: 'income', title: action.title || "Hisobni to'ldirish", cardId: action.cardId })
      }

    case 'PAY': // o'tkazma yoki to'lov — tekshiruvlar execute() ichida
      return {
        ...state,
        cards: changeBalance(
          action.toCardId ? changeBalance(state.cards, action.toCardId, action.amount) : state.cards,
          action.cardId, -(action.amount + (action.fee || 0))
        ),
        transactions: (() => {
          let txs = addTx(state, { type: 'out', amount: action.amount + (action.fee || 0), category: action.category, title: action.title, cardId: action.cardId, fee: action.fee || 0 })
          if (action.toCardId) txs = [{ id: uid(), date: new Date().toISOString(), type: 'in', amount: action.amount, category: 'transfer', title: "O'z kartalararo o'tkazma", cardId: action.toCardId }, ...txs]
          return txs
        })()
      }

    case 'ADD_AUTOPAY':
      return { ...state, autopayments: [...state.autopayments, action.item] }
    case 'TOGGLE_AUTOPAY':
      return { ...state, autopayments: state.autopayments.map(a => a.id === action.id ? { ...a, active: !a.active } : a) }
    case 'REMOVE_AUTOPAY':
      return { ...state, autopayments: state.autopayments.filter(a => a.id !== action.id) }

    case 'OPEN_DEPOSIT':
      return {
        ...state,
        cards: changeBalance(state.cards, action.deposit.cardId, -action.deposit.amount),
        deposits: [...state.deposits, action.deposit],
        transactions: addTx(state, { type: 'out', amount: action.deposit.amount, category: 'deposit', title: `Omonat ochildi: ${action.deposit.name}`, cardId: action.deposit.cardId })
      }
    case 'CLOSE_DEPOSIT': {
      const d = state.deposits.find(x => x.id === action.id)
      if (!d) return state
      const total = d.amount + d.earned
      return {
        ...state,
        cards: changeBalance(state.cards, d.cardId, total),
        deposits: state.deposits.filter(x => x.id !== action.id),
        transactions: addTx(state, { type: 'in', amount: total, category: 'deposit', title: `Omonat yopildi: ${d.name}`, cardId: d.cardId })
      }
    }

    case 'TAKE_LOAN':
      return {
        ...state,
        cards: changeBalance(state.cards, action.loan.cardId, action.loan.amount),
        loans: [...state.loans, action.loan],
        transactions: addTx(state, { type: 'in', amount: action.loan.amount, category: 'loan', title: `Kredit olindi: ${action.loan.name}`, cardId: action.loan.cardId })
      }
    case 'LOAN_PAYMENT': {
      const loan = state.loans.find(l => l.id === action.id)
      if (!loan) return state
      const remaining = Math.max(0, loan.remaining - action.principalPart)
      return {
        ...state,
        cards: changeBalance(state.cards, loan.cardId, -action.amount),
        loans: state.loans.map(l => l.id === action.id
          ? { ...l, remaining, paidMonths: l.paidMonths + 1, lastPaid: monthKey(), closed: remaining <= 1 }
          : l),
        transactions: addTx(state, { type: 'out', amount: action.amount, category: 'loan', title: `Kredit to'lovi: ${loan.name}`, cardId: loan.cardId })
      }
    }

    case 'ADD_GOAL':
      return { ...state, savingGoals: [...state.savingGoals, action.goal] }
    case 'GOAL_DEPOSIT':
      return {
        ...state,
        cards: changeBalance(state.cards, action.cardId, -action.amount),
        savingGoals: state.savingGoals.map(g => g.id === action.id ? { ...g, saved: g.saved + action.amount } : g),
        transactions: addTx(state, { type: 'out', amount: action.amount, category: 'deposit', title: `Jamg'arma: ${action.title}`, cardId: action.cardId })
      }
    case 'REMOVE_GOAL': {
      const g = state.savingGoals.find(x => x.id === action.id)
      if (!g) return state
      const cardId = state.cards[0]?.id
      return {
        ...state,
        cards: g.saved && cardId ? changeBalance(state.cards, cardId, g.saved) : state.cards,
        savingGoals: state.savingGoals.filter(x => x.id !== action.id),
        transactions: g.saved && cardId ? addTx(state, { type: 'in', amount: g.saved, category: 'deposit', title: `Jamg'arma qaytarildi: ${g.title}`, cardId }) : state.transactions
      }
    }

    // Avtomatlashtirish dvigateli natijalari — bitta atomik yangilanish
    case 'AUTOMATION_RESULT':
      return action.next

    case 'RESET':
      return initialState()
    default:
      return state
  }
}

// ---------- AVTOMATLASHTIRISH DVIGATELI ----------
// Ilova ochilganda (va har daqiqada) ishga tushadi:
//  1) Avto-to'lovlar: belgilangan kunda oyiga bir marta yechiladi
//  2) Omonatlar: har oy foiz hisoblanadi (oylik kapitalizatsiya)
//  3) Kreditlar: har oy annuitet to'lovi avtomatik yechiladi
//  4) Jamg'arma maqsadlari: har oy avtomatik ajratma
function runAutomation(state, now = new Date()) {
  const log = []
  let s = state
  const mk = monthKey(now)
  const today = now.getDate()
  const findCard = (id) => s.cards.find(c => c.id === id)

  // 1) Avto-to'lovlar
  const autopayments = []
  for (const ap of s.autopayments) {
    if (!ap.active || ap.lastRun === mk || today < ap.day) { autopayments.push(ap); continue }
    const card = findCard(ap.cardId)
    if (!card || card.blocked || card.balance < ap.amount) {
      if (ap.lastFail !== mk) log.push(`⚠️ Avto-to'lov bajarilmadi: ${ap.title} (mablag' yetarli emas yoki karta bloklangan)`)
      autopayments.push({ ...ap, lastFail: mk })
      continue
    }
    s = { ...s, cards: changeBalance(s.cards, ap.cardId, -ap.amount), transactions: addTx(s, { type: 'out', amount: ap.amount, category: ap.category, title: `Avto-to'lov: ${ap.title}`, cardId: ap.cardId, auto: true }) }
    log.push(`✅ Avto-to'lov: ${ap.title} — ${money(ap.amount)}`)
    autopayments.push({ ...ap, lastRun: mk, runs: (ap.runs || 0) + 1 })
  }
  s = { ...s, autopayments }

  // 2) Omonat foizlari (o'tgan har bir to'liq oy uchun)
  s = {
    ...s,
    deposits: s.deposits.map(d => {
      const start = new Date(d.start)
      const monthsPassed = Math.min(d.months, (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth() - (now.getDate() < start.getDate() ? 1 : 0))
      if (monthsPassed <= d.accruedMonths) return d
      let earned = d.earned
      for (let i = d.accruedMonths; i < monthsPassed; i++) earned += (d.amount + earned) * d.rate / 100 / 12
      log.push(`💰 Omonat foizi: ${d.name} +${money(earned - d.earned)}`)
      return { ...d, earned, accruedMonths: monthsPassed }
    })
  }

  // 3) Kredit to'lovlari
  for (const loan of s.loans) {
    if (loan.closed || loan.lastPaid === mk || today < loan.day) continue
    const start = new Date(loan.start)
    if (monthKey(start) === mk) continue // birinchi oy to'lovsiz
    const pay = Math.min(loan.monthly, loan.remaining + loan.remaining * loan.rate / 100 / 12)
    const card = findCard(loan.cardId)
    if (!card || card.balance < pay) {
      if (loan.lastFail !== mk) {
        log.push(`⚠️ Kredit to'lovi bajarilmadi: ${loan.name}`)
        s = { ...s, loans: s.loans.map(l => l.id === loan.id ? { ...l, lastFail: mk } : l) }
      }
      continue
    }
    const interest = loan.remaining * loan.rate / 100 / 12
    s = reducer(s, { type: 'LOAN_PAYMENT', id: loan.id, amount: pay, principalPart: pay - interest })
    s.transactions[0].auto = true
    log.push(`🏦 Kredit to'lovi: ${loan.name} — ${money(pay)}`)
  }

  // 4) Jamg'arma maqsadlariga oylik avto-ajratma
  for (const g of s.savingGoals) {
    if (!g.monthly || g.lastRun === mk || g.saved >= g.target) continue
    const card = findCard(g.cardId)
    const amt = Math.min(g.monthly, g.target - g.saved)
    if (!card || card.balance < amt) continue
    s = reducer(s, { type: 'GOAL_DEPOSIT', id: g.id, amount: amt, cardId: g.cardId, title: g.title })
    s = { ...s, savingGoals: s.savingGoals.map(x => x.id === g.id ? { ...x, lastRun: mk } : x) }
    s.transactions[0].auto = true
    log.push(`🎯 Jamg'armaga ajratildi: ${g.title} — ${money(amt)}`)
  }

  return { next: s, log }
}

export function BankProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, load)
  const [notifications, setNotifications] = useState([])
  const stateRef = useRef(state)
  stateRef.current = state

  // Saqlash
  useEffect(() => {
    try { localStorage.setItem(storageKey(), JSON.stringify(state)) } catch { /* to'lgan */ }
  }, [state])

  // Avtomatlashtirishni ishga tushirish
  useEffect(() => {
    const tick = () => {
      if (!stateRef.current.registered) return
      const { next, log } = runAutomation(stateRef.current)
      if (log.length) {
        dispatch({ type: 'AUTOMATION_RESULT', next })
        setNotifications(n => [...log.map(text => ({ id: uid(), text })), ...n].slice(0, 20))
        notifyBot('🤖 *Avtomatik amallar*\n' + log.join('\n'))
      }
    }
    tick()
    const t = setInterval(tick, 60_000)
    return () => clearInterval(t)
  }, [state.registered])

  // Tekshiruvli to'lov/o'tkazma. Xato bo'lsa matn qaytaradi.
  function execute({ cardId, amount, fee = 0, category, title, toCardId, notify = true }) {
    const card = state.cards.find(c => c.id === cardId)
    amount = Number(amount)
    if (!card) return 'Karta tanlanmagan'
    if (card.blocked) return 'Karta bloklangan'
    if (!amount || amount <= 0) return "Summa noto'g'ri"
    if (amount < 1000) return "Minimal summa 1 000 so'm"
    if (card.balance < amount + fee) return "Mablag' yetarli emas"
    dispatch({ type: 'PAY', cardId, amount, fee, category, title, toCardId })
    if (notify) notifyBot(`💳 *${title}*\nSumma: ${money(amount)}${fee ? `\nKomissiya: ${money(fee)}` : ''}\nKarta: •••• ${card.number.slice(-4)}\nQoldiq: ${money(card.balance - amount - fee)}`)
    return null
  }

  const totalBalance = state.cards.reduce((s, c) => s + (c.currency === 'UZS' ? c.balance : 0), 0)

  const value = {
    state, dispatch, execute, totalBalance,
    notifications, clearNotifications: () => setNotifications([]),
    helpers: { annuity, monthKey }
  }
  return <BankContext.Provider value={value}>{children}</BankContext.Provider>
}

export function useBank() {
  return useContext(BankContext)
}

export { runAutomation }
