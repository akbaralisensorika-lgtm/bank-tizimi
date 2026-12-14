import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useBank } from './store/BankContext'
import { tg } from './lib/telegram'
import Layout from './components/Layout'
import Onboarding from './pages/Onboarding'
import PinLock from './pages/PinLock'
import Home from './pages/Home'
import Transfer from './pages/Transfer'
import Payments from './pages/Payments'
import Automation from './pages/Automation'
import Products from './pages/Products'
import History from './pages/History'
import Profile from './pages/Profile'

export default function App() {
  const { state } = useBank()
  const [unlocked, setUnlocked] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  // Telegram "Orqaga" tugmasi
  useEffect(() => {
    if (!tg?.BackButton) return
    const back = () => navigate(-1)
    if (location.pathname !== '/') { tg.BackButton.show(); tg.BackButton.onClick(back) }
    else tg.BackButton.hide()
    return () => tg.BackButton.offClick(back)
  }, [location.pathname, navigate])

  if (!state.registered) return <Onboarding onDone={() => setUnlocked(true)} />
  if (!unlocked) return <PinLock onUnlock={() => setUnlocked(true)} />

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/transfer" element={<Transfer />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/automation" element={<Automation />} />
        <Route path="/products" element={<Products />} />
        <Route path="/history" element={<History />} />
        <Route path="/profile" element={<Profile onLock={() => setUnlocked(false)} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
