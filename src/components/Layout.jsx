import { NavLink } from 'react-router-dom'
import { Home, ArrowLeftRight, Bot, History, User } from 'lucide-react'
import { haptic } from '../lib/telegram'

const tabs = [
  { to: '/', icon: Home, label: 'Asosiy' },
  { to: '/transfer', icon: ArrowLeftRight, label: "O'tkazma" },
  { to: '/automation', icon: Bot, label: 'Avto' },
  { to: '/history', icon: History, label: 'Tarix' },
  { to: '/profile', icon: User, label: 'Profil' }
]

export default function Layout({ children }) {
  return (
    <div className="mx-auto max-w-md min-h-screen pb-24">
      <main className="px-4 pt-4">{children}</main>
      <nav className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-800 bg-slate-900/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto max-w-md grid grid-cols-5">
          {tabs.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} end onClick={() => haptic('light')}
              className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 text-[11px] ${isActive ? 'text-blue-400' : 'text-slate-500'}`}>
              <Icon size={22} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
