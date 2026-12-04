import {
  Upload, Search, BarChart3, FileText,
  Settings, History, Globe, LayoutDashboard
} from 'lucide-react'

const navItems = [
  { id: 'dashboard', label: 'Console Overview', icon: LayoutDashboard },
  { id: 'analyze', label: 'Analyze APK', icon: Upload },
  { id: 'search', label: 'Search Threats', icon: Search },
  { id: 'reports', label: 'Threat Archives', icon: FileText },
  { id: 'analytics', label: 'Risk Analytics', icon: BarChart3 },
  { id: 'surveillance', label: 'Live Surveillance', icon: Globe },
]

const bottomItems = [
  { id: 'history', label: 'Audit Trail', icon: History },
  { id: 'settings', label: 'Configuration', icon: Settings },
]

export default function Sidebar({ active, onNavigate }) {
  return (
    <aside className="fixed left-0 top-16 bottom-0 w-64 bg-white border-r border-slate-200/80 flex flex-col justify-between py-4 z-40">
      {/* Main Nav */}
      <nav className="flex flex-col gap-1 px-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 px-3 mb-2">
          Security Modules
        </p>
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`
              flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer
              ${active === item.id
                ? 'bg-[#2C4A8C]/10 text-[#2C4A8C] border border-[#2C4A8C]/20 shadow-xs'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800 border border-transparent'
              }
            `}
          >
            <item.icon className={`w-4 h-4 ${active === item.id ? 'text-[#2C4A8C]' : 'text-slate-400'}`} />
            {item.label}
          </button>
        ))}
      </nav>

      {/* Bottom Nav */}
      <nav className="flex flex-col gap-1 px-3 border-t border-slate-100 pt-3">
        {bottomItems.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`
              flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer
              ${active === item.id
                ? 'bg-[#2C4A8C]/10 text-[#2C4A8C] border border-[#2C4A8C]/20 shadow-xs'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800 border border-transparent'
              }
            `}
          >
            <item.icon className={`w-4 h-4 ${active === item.id ? 'text-[#2C4A8C]' : 'text-slate-400'}`} />
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  )
}
