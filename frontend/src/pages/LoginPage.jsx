import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight, CheckCircle2 } from 'lucide-react'

function SignalLabGraphic() {
  return (
    <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
      <div className="relative h-56 rounded border border-slate-200/80 bg-[#FAFAFB] signal-grid-bg overflow-hidden flex items-center justify-center">
        <svg viewBox="0 0 360 220" className="w-full h-full">
          <defs>
            <linearGradient id="meshFill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2C4A8C" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2C4A8C" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Architectural axes */}
          <line x1="180" y1="16" x2="180" y2="204" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="20" y1="130" x2="340" y2="130" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />

          {/* Signal mountain profile */}
          <polygon
            fill="url(#meshFill)"
            points="35,165 85,158 125,138 155,146 180,58 208,132 242,102 276,152 325,165"
          />
          <polyline
            fill="none"
            stroke="#2C4A8C"
            strokeWidth="2"
            points="35,165 85,158 125,138 155,146 180,58 208,132 242,102 276,152 325,165"
          />

          {/* Secondary trace */}
          <polyline
            fill="none"
            stroke="#94A3B8"
            strokeWidth="1.25"
            strokeDasharray="4 3"
            points="35,172 95,170 140,158 180,108 222,155 275,166 325,172"
          />

          {/* Highlighted peak */}
          <circle cx="180" cy="58" r="5" fill="#2C4A8C" />
          <circle cx="180" cy="58" r="10" fill="none" stroke="#2C4A8C" strokeOpacity="0.3" strokeWidth="1.5" />
          <circle cx="242" cy="102" r="3.5" fill="#DC2626" />
        </svg>
      </div>
    </div>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextSection = searchParams.get('next') || 'dashboard'

  const [isSignup, setIsSignup] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [autoFilled, setAutoFilled] = useState(false)

  const handleFillDemo = () => {
    setForm({
      name: 'Demo Analyst',
      email: 'analyst@boi.org.in',
      password: 'ShieldScanDemo2026!',
    })
    setError('')
    setAutoFilled(true)
    setTimeout(() => setAutoFilled(false), 3000)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.email || !form.password) {
      setError('Please enter your work email and password.')
      return
    }
    if (isSignup && !form.name.trim()) {
      setError('Please enter your full name to create an account.')
      return
    }
    const target = nextSection === 'search' || nextSection === 'analyze'
      ? `/dashboard?section=${nextSection}`
      : '/dashboard'
    navigate(target)
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white text-slate-900 font-sans antialiased">

      {/* ═══ LEFT PANEL: AUTH FORM ═══ */}
      <div className="lg:col-span-6 flex flex-col justify-between px-8 sm:px-14 py-8 bg-white">
        {/* Top brand */}
        <div
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 cursor-pointer w-fit"
        >
          <div className="w-7 h-7 rounded-md bg-[#2C4A8C] flex items-center justify-center text-white font-bold text-xs">
            S
          </div>
          <span className="text-sm font-semibold tracking-tight text-slate-900">
            ShieldScan <span className="text-[#2C4A8C]">AI</span>
          </span>
        </div>

        {/* Form container */}
        <div className="w-full max-w-sm mx-auto my-10">
          <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2">
            Analyst Portal
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            {isSignup ? 'Create your account' : 'Sign in to ShieldScan AI'}
          </h1>
          <p className="text-xs text-slate-500 mt-1 mb-6">
            {isSignup
              ? 'Create a demo account to explore the analyst workspace.'
              : 'Access your workspace to investigate Android threats.'}
          </p>

          {/* Segmented Log in / Sign up tabs */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-md border border-slate-200 mb-5">
            <button
              type="button"
              onClick={() => { setIsSignup(false); setError('') }}
              className={`py-1.5 text-xs font-medium rounded transition cursor-pointer ${
                !isSignup ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => { setIsSignup(true); setError('') }}
              className={`py-1.5 text-xs font-medium rounded transition cursor-pointer ${
                isSignup ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Full name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Demo Analyst"
                  className="w-full px-3 py-2 rounded-md border border-slate-200 text-xs text-slate-800 bg-white
                    focus:outline-none focus:ring-2 focus:ring-[#2C4A8C]/15 focus:border-[#2C4A8C] transition placeholder:text-slate-400"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Work email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@organization.com"
                className="w-full px-3 py-2 rounded-md border border-slate-200 text-xs text-slate-800 bg-white
                  focus:outline-none focus:ring-2 focus:ring-[#2C4A8C]/15 focus:border-[#2C4A8C] transition placeholder:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter your password"
                  className="w-full px-3 py-2 pr-9 rounded-md border border-slate-200 text-xs text-slate-800 bg-white
                    focus:outline-none focus:ring-2 focus:ring-[#2C4A8C]/15 focus:border-[#2C4A8C] transition placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Single-line clickable demo credentials autofill */}
            <div className="flex items-center justify-between pt-0.5">
              <button
                type="button"
                onClick={handleFillDemo}
                className="text-[11px] font-mono text-[#2C4A8C] hover:underline cursor-pointer flex items-center gap-1.5"
              >
                <span>↳ Use demo credentials</span>
                <span className="text-slate-400">analyst@boi.org.in</span>
              </button>
              {autoFilled && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                  <CheckCircle2 className="w-3 h-3" /> Filled
                </span>
              )}
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-md">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-[#2C4A8C] text-white text-xs font-medium rounded-md hover:bg-[#223A70] transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{isSignup ? 'Create account' : 'Sign in'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        <div className="text-[11px] text-slate-400 font-mono">
          Bank of India × IIT Hyderabad Security Workspace
        </div>
      </div>

      {/* ═══ RIGHT PANEL: SIGNAL LAB VISUAL ═══ */}
      <div className="hidden lg:flex lg:col-span-6 flex-col justify-between px-12 py-8 bg-[#F6F7F9] border-l border-slate-200">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-slate-400">
          <span>SHIELDSCAN / SIGNAL LAB</span>
          <span>FIG. 02</span>
        </div>

        <div className="max-w-md mx-auto w-full space-y-6">
          <SignalLabGraphic />
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#2C4A8C] mb-1.5">
              <span>◉</span>
            </div>
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
              See the signals behind the score.
            </h2>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Connect app behavior to banking fraud indicators, with evidence you can inspect and share.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400 border-t border-slate-200 pt-4">
          <span>AUTHORIZED ANALYST ACCESS / SHIELDSCAN AI</span>
          <span>01 / APK ANALYSIS &nbsp; 02 / FRAUD DEFENSE &nbsp; 03 / STIX 2.1</span>
        </div>
      </div>

    </div>
  )
}
