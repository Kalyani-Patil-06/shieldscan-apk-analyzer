import {
  LayoutDashboard, Upload, Search, FileText,
  BarChart3, Globe, ShieldCheck
} from 'lucide-react'

const navItems = [
  { id: 'dashboard', label: 'Console Overview', icon: LayoutDashboard },
  { id: 'analyze', label: 'Analyze APK', icon: Upload },
  { id: 'search', label: 'Search Threats', icon: Search },
  { id: 'reports', label: 'Threat Archives', icon: FileText },
  { id: 'analytics', label: 'Risk Analytics', icon: BarChart3 },
  { id: 'surveillance', label: 'Live Surveillance', icon: Globe },
  { id: 'history', label: 'Audit Trail / Config', icon: ShieldCheck },
]

export default function Sidebar({ active, onNavigate }) {
  return (
    <aside className="fixed left-0 top-14 bottom-0 w-60 bg-white border-r border-slate-200 flex flex-col justify-between py-5 z-40">
      {/* Main Nav */}
      <nav className="flex flex-col gap-0.5 px-3">
        <p className="text-[10px] font-mono font-medium uppercase tracking-widest text-slate-400 px-3 mb-2">
          Workspace
        </p>
        {navItems.map((item) => {
          const isActive = active === item.id || (item.id === 'history' && active === 'settings')
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`
                relative flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition cursor-pointer
                ${isActive
                  ? 'bg-[#2C4A8C]/8 text-[#2C4A8C] font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }
              `}
            >
              {isActive && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#2C4A8C]" />
              )}
              <item.icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#2C4A8C]' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Bottom Environment Info Card */}
      <div className="px-4">
        <div className="border-t border-slate-200 pt-4">
          <p className="text-[9px] font-mono uppercase tracking-widest text-slate-400 mb-1">
            Environment
          </p>
          <p className="text-xs font-semibold text-slate-800">Analyst sandbox</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Live SQLite + XGBoost</p>
        </div>
      </div>
    </aside>
  )
}
