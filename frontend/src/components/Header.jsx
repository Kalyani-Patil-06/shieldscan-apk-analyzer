import { Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function Header({ onNewAnalysis }) {
  const navigate = useNavigate()

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-white border-b border-slate-200">
      <div className="flex items-center justify-between h-full px-5">
        {/* Brand & Breadcrumb */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2 cursor-pointer"
          >
            <div className="w-6 h-6 rounded bg-[#2C4A8C] flex items-center justify-center text-white font-bold text-[11px]">
              S
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              ShieldScan <span className="text-[#2C4A8C]">AI</span>
            </span>
          </button>
          <span className="hidden sm:inline-block text-xs text-slate-400 font-normal">
            / Analyst workspace
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Engines Active
          </span>

          {onNewAnalysis && (
            <button
              type="button"
              onClick={onNewAnalysis}
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#2C4A8C] text-white text-xs font-medium hover:bg-[#223A70] transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New analysis
            </button>
          )}

          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-6 h-6 rounded-full bg-slate-900 text-white text-[10px] font-semibold flex items-center justify-center">
              DA
            </div>
            <span className="text-xs font-medium text-slate-700">Demo Analyst</span>
          </div>
        </div>
      </div>
    </header>
  )
}
