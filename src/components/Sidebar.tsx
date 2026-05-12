import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import {
  LayoutDashboard,
  PenTool,
  Lightbulb,
  CalendarDays,
  HeartHandshake,
  UserCog,
  Settings,
  LogOut,
  Menu,
  X,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: PenTool, label: 'Content Studio', path: '/studio' },
  { icon: Lightbulb, label: 'Topic Research', path: '/topics' },
  { icon: CalendarDays, label: 'Content Calendar', path: '/calendar' },
  { icon: HeartHandshake, label: 'Engagement', path: '/engagement' },
  { icon: UserCog, label: 'Profile Optimizer', path: '/profile' },
  { icon: Settings, label: 'Settings', path: '/settings' },
]

export function Sidebar() {
  const location = useLocation()
  const { user, logout } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const sidebarClasses = `fixed top-0 left-0 h-full bg-white dark:bg-[#1E293B] border-r border-gray-200 dark:border-gray-700 z-50 transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 left-4 z-[60] p-2 rounded-lg bg-white dark:bg-[#1E293B] shadow md:hidden"
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Overlay for mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={sidebarClasses}>
        {/* Logo */}
        <div className={`flex items-center gap-3 h-16 px-4 border-b border-gray-200 dark:border-gray-700 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-lg bg-[#0077B5] flex items-center justify-center flex-shrink-0">
            <Sparkles size={18} className="text-white" />
          </div>
          {!collapsed && (
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-[#0077B5]">Linked</span>
              <span className="font-bold text-lg text-gray-800 dark:text-white">Pulse</span>
            </div>
          )}
        </div>

        {/* Toggle button */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-[#0077B5] text-white flex items-center justify-center shadow hover:bg-[#005885] transition-colors hidden md:flex"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        {/* Navigation */}
        <nav className="p-2 space-y-1 mt-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${isActive
                  ? 'bg-[#0077B5]/10 text-[#0077B5] font-medium'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50 hover:text-gray-900 dark:hover:text-white'
                  } ${collapsed ? 'justify-center' : ''}`}
              >
                <item.icon size={20} className={`flex-shrink-0 ${isActive ? 'text-[#0077B5]' : 'group-hover:text-gray-900 dark:group-hover:text-white'}`} />
                {!collapsed && <span className="text-sm">{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* Bottom: User */}
        <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-gray-200 dark:border-gray-700">
          <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="w-8 h-8 rounded-full flex-shrink-0" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#0077B5] flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-bold">
                  {user?.name?.charAt(0) || 'U'}
                </span>
              </div>
            )}
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user?.name || 'User'}
                </p>
                <button
                  onClick={logout}
                  className="text-xs text-gray-500 dark:text-gray-400 hover:text-[#0077B5] flex items-center gap-1"
                >
                  <LogOut size={12} />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
