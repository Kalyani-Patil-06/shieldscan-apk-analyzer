import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Sparkles, CheckCircle2 } from 'lucide-react'

export default function LoginPage() {
  const navigate = useNavigate()
  const [isSignup, setIsSignup] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [autoFilled, setAutoFilled] = useState(false)

  // One-click demo credentials autofill
  const handleFillDemo = () => {
    setIsSignup(false)
    setForm({
      name: 'Cyber Analyst',
      email: 'analyst@boi.org.in',
      password: 'ShieldScanDemo2026!'
    })
    setError('')
    setAutoFilled(true)
    setTimeout(() => setAutoFilled(false), 3000)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.email || !form.password) {
      setError('Please fill in all required fields.')
      return
    }
    if (isSignup && !form.name) {
      setError('Please enter your full name.')
      return
    }
    // Navigate to dashboard
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen flex bg-white font-sans text-slate-800 antialiased selection:bg-blue-100 selection:text-[#2C4A8C]">
      
      {/* Left Panel — Clean Minimal Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-8 md:px-16 bg-white">
        <div className="w-full max-w-sm">
          
          {/* Back Button */}
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-slate-400 hover:text-[#2C4A8C] transition mb-8 group cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-xs font-semibold">Back to Home</span>
          </button>

          {/* Logo & Header */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-[#2C4A8C] flex items-center justify-center text-white font-bold text-sm">
                S
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900">
                Shield<span className="text-[#2C4A8C]">Scan</span> AI
              </span>
            </div>
            
            <h2 className="text-2xl font-bold text-slate-900">
              {isSignup ? 'Create Security Account' : 'Analyst Access'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {isSignup
                ? 'Register your analyst credentials to begin scanning.'
                : 'Sign in to access the automated APK threat intelligence console.'
              }
            </p>
          </div>

          {/* DEMO LOGIN ONE-CLICK SHORTCUT */}
          <div className="mb-5 p-2.5 rounded-lg bg-blue-50/70 border border-blue-100 flex items-center justify-between">
            <button
              type="button"
              onClick={handleFillDemo}
              className="text-xs font-semibold text-[#2C4A8C] hover:underline flex items-center gap-1.5 cursor-pointer text-left"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#2C4A8C]" />
              Click here to fill demo credentials
            </button>
            {autoFilled && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                <CheckCircle2 className="w-3 h-3" /> Filled
              </span>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Security Analyst"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs text-slate-700
                    focus:outline-none focus:ring-2 focus:ring-[#2C4A8C]/20 focus:border-[#2C4A8C] transition
                    placeholder:text-slate-400 bg-slate-50"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Institutional Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="analyst@boi.org.in"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs text-slate-700
                  focus:outline-none focus:ring-2 focus:ring-[#2C4A8C]/20 focus:border-[#2C4A8C] transition
                  placeholder:text-slate-400 bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs text-slate-700
                    focus:outline-none focus:ring-2 focus:ring-[#2C4A8C]/20 focus:border-[#2C4A8C] transition
                    placeholder:text-slate-400 bg-slate-50 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">{error}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-[#2C4A8C] text-white font-semibold rounded-lg hover:bg-[#233b70] transition
                shadow-sm text-xs cursor-pointer mt-2"
            >
              {isSignup ? 'Register Account' : 'Authenticate & Enter Console'}
            </button>
          </form>

          {/* Toggle */}
          <p className="text-xs text-slate-500 text-center mt-6">
            {isSignup ? 'Already have access?' : "Need new security access?"}
            <button
              onClick={() => { setIsSignup(!isSignup); setError('') }}
              className="text-[#2C4A8C] font-semibold ml-1 hover:underline cursor-pointer"
            >
              {isSignup ? 'Sign In' : 'Request Access'}
            </button>
          </p>
        </div>
      </div>

      {/* Right Panel — Visual Image Background */}
      <div className="hidden lg:flex flex-1 relative bg-slate-900 items-center justify-center overflow-hidden">
        <img 
          src="/hero-bg.png" 
          alt="Cyber Background" 
          className="absolute inset-0 w-full h-full object-cover opacity-35" 
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#2C4A8C]/80 via-slate-950/90 to-slate-950/95"></div>
        <div className="relative z-10 text-center max-w-sm px-6">
          <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center mx-auto mb-6 text-blue-200 font-bold">
            🛡️
          </div>
          <h3 className="text-2xl font-bold text-white mb-3 tracking-tight">
            Institutional Threat Intelligence
          </h3>
          <p className="text-xs text-blue-100/80 leading-relaxed">
            Real-time static bytecode extraction, ML-driven fraud detection, and instant CERT-In compliant STIX 2.1 intelligence generation.
          </p>
          <div className="mt-8 pt-8 border-t border-white/10 grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-lg font-bold text-white">96.4%</p>
              <p className="text-[10px] text-blue-200 mt-0.5">Accuracy</p>
            </div>
            <div>
              <p className="text-lg font-bold text-white">&lt; 10m</p>
              <p className="text-[10px] text-blue-200 mt-0.5">Analysis</p>
            </div>
            <div>
              <p className="text-lg font-bold text-white">STIX 2.1</p>
              <p className="text-[10px] text-blue-200 mt-0.5">Automated</p>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}
