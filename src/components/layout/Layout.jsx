import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { FileText, LogOut, Maximize2, Minimize2, Users, FileText as FileIcon } from 'lucide-react'

export default function Layout({ children }) {
  const { user, signOut } = useAuth()
  const [isFullscreen, setIsFullscreen] = useState(false)

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  const isAdmin = user?.role === 'ADMIN'

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/50">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-slate-800 to-slate-600 flex items-center justify-center shadow-lg shadow-slate-200">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
                Tuleh
              </span>
              <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase">
                Meeting Minutes
              </p>
            </div>
          </Link>

          {/* Right side actions */}
          <div className="flex items-center gap-2">
            {/* Fullscreen toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-2.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
            </button>

            {/* User info & Logout */}
            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div className="hidden sm:flex flex-col items-end">
                <p className="text-sm font-semibold text-slate-900">
                  {user?.name || user?.email}
                </p>
                <p className="text-xs text-slate-500">{user?.role || 'User'}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center text-white font-semibold shadow-md">
                {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase()}
              </div>
              <button
                onClick={signOut}
                className="p-2.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                title="Keluar"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Admin Menu - Below header */}
        {isAdmin && (
          <div className="border-t border-slate-200/50 bg-slate-50/50">
            <div className="flex items-center justify-center gap-1 px-4 sm:px-6 lg:px-8 py-2">
              <NavLink
                to="/"
                className={({ isActive }) =>
                  `px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-slate-900'
                      : 'text-slate-500 hover:text-slate-700'
                  }`
                }
              >
                Notulensi
              </NavLink>
              <span className="text-slate-300">|</span>
              <NavLink
                to="/users"
                className={({ isActive }) =>
                  `px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-slate-900'
                      : 'text-slate-500 hover:text-slate-700'
                  }`
                }
              >
                Manajemen User
              </NavLink>
            </div>
          </div>
        )}
      </header>

      {/* Main content */}
      <main className="p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  )
}
