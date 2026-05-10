import React from 'react'
import { NavLink } from 'react-router-dom'

const Header = ({ sidebarOpen, setSidebarOpen, isLightTheme, toggleTheme }) => {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const isAdmin = user.role === 'admin'

  const links = [
    { to: '/', label: 'Login', icon: 'L' },
    { to: '/dashboard', label: 'Dashboard', icon: 'B' },
    { to: '/home', label: 'Home', icon: 'H' },
    { to: '/product', label: 'Product', icon: 'P' },
    { to: '/cart', label: 'Cart', icon: 'C' },
    { to: '/profile', label: 'Profile', icon: 'U' },
    { to: '/products', label: 'Products', icon: 'D' },
    { to: '/tasks', label: 'Tasks', icon: 'T' },
    { to: '/activity-log', label: 'Activity', icon: 'O' },
  ]

  if (isAdmin) {
    links.push({ to: '/all-users', label: 'All Users', icon: 'A' })
  }

  return (
    <>
      {!sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="fixed left-45 top-4 z-[60] hidden rounded-2xl border border-cyan-300/25 bg-slate-950/90 px-4 py-3 text-sm font-black text-cyan-100 shadow-xl shadow-cyan-500/15 backdrop-blur-md md:block"
        >
          Menu
        </button>
      )}

      <aside
        className={`glass-panel fixed bottom-0 left-0 top-auto z-50 w-full border-x-0 border-b-0 px-3 py-3 text-white transition-transform duration-300 md:top-0 md:h-screen md:w-72 md:overflow-y-auto md:border-y-0 md:border-l-0 md:px-5 md:py-6 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:-translate-x-full'
        }`}
      >
      <div className="hidden md:block">
        <div className="mb-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 via-violet-500 to-emerald-400 font-black text-white shadow-lg shadow-cyan-500/20">
              M
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight">MyApp</h1>
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-cyan-200/70">Control Hub</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-2xl border border-white/10 bg-white/8 px-3 py-2 text-xs font-black text-slate-200 hover:bg-white/12"
            >
              {isLightTheme ? 'Dark' : 'Light'}
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="grid h-10 w-10 place-items-center rounded-2xl border border-white/10 bg-white/8 text-xl font-black text-slate-200 hover:bg-white/12"
              aria-label="Close sidebar"
            >
              {'<'}
            </button>
          </div>
        </div>
      </div>

      <nav className="grid grid-cols-4 gap-2 md:flex md:flex-col md:gap-3 md:pb-6">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `group flex items-center justify-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold backdrop-blur-md md:justify-start md:px-4 md:text-base ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/90 via-violet-500/90 to-emerald-500/80 text-white shadow-lg shadow-cyan-500/20'
                  : 'bg-white/6 text-slate-300 hover:bg-white/12 hover:text-white hover:shadow-lg hover:shadow-violet-500/10'
              }`
            }
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/10 text-xs font-black ring-1 ring-white/10 group-hover:scale-105">
              {link.icon}
            </span>
            <span className="hidden md:inline">{link.label}</span>
          </NavLink>
        ))}
      </nav>
      </aside>
    </>
  )
}

export default Header
