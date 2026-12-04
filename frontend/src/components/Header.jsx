import { Bell } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function Header() {
  const navigate = useNavigate()

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="flex items-center justify-between h-full px-6">
        {/* Brand */}
        <div 
          onClick={() => navigate('/')} 
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-[#2C4A8C] flex items-center justify-center text-white font-bold text-sm shadow-sm shadow-[#2C4A8C]/20">
            S
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            Shield<span className="text-[#2C4A8C]">Scan</span>
            <span className="text-[11px] font-semibold text-[#2C4A8C] bg-blue-50 px-1.5 py-0.5 rounded ml-1 border border-blue-100">
              AI
            </span>
          </span>
          <span className="hidden sm:inline-block text-xs text-slate-400 border-l border-slate-200 pl-3 ml-2">
            Banking Threat Intelligence Console
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Engines Active
          </span>
          <button className="relative p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full"></span>
          </button>
          <div className="w-8 h-8 rounded-full bg-[#2C4A8C] flex items-center justify-center text-white text-xs font-semibold shadow-xs">
            CA
          </div>
        </div>
      </div>
    </header>
  )
}
