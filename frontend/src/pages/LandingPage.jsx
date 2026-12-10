import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Upload, Search } from 'lucide-react'

function HeroSignalMap() {
  return (
    <div className="w-full max-w-[360px] ml-auto rounded-lg border border-slate-700/70 bg-[#0F1B3D]/85 backdrop-blur-sm p-4 shadow-xl">
      <div className="flex items-center justify-between text-[10px] font-mono tracking-wider text-slate-400 pb-3 mb-3 border-b border-slate-700/60">
        <span>FIG. 01 / SIGNAL MAP</span>
        <span className="text-blue-300">SCAN MODE · APK</span>
      </div>

      <div className="relative h-40 rounded border border-slate-700/60 bg-[#081026] overflow-hidden dark-signal-grid-bg flex items-center justify-center">
        <svg viewBox="0 0 320 150" className="w-full h-full">
          <defs>
            <radialGradient id="signalGlow" cx="50%" cy="55%" r="45%">
              <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#2C4A8C" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#081026" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="waveLine" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#93C5FD" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="320" height="150" fill="url(#signalGlow)" />

          {/* Coordinate crosshairs */}
          <line x1="160" y1="12" x2="160" y2="138" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="20" y1="78" x2="300" y2="78" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />

          {/* Concentric scanner rings */}
          <circle cx="160" cy="78" r="24" fill="none" stroke="#3B82F6" strokeOpacity="0.35" strokeWidth="1" />
          <circle cx="160" cy="78" r="46" fill="none" stroke="#60A5FA" strokeOpacity="0.22" strokeWidth="1" />
          <circle cx="160" cy="78" r="68" fill="none" stroke="#93C5FD" strokeOpacity="0.12" strokeWidth="1" />

          {/* Signal waveform */}
          <polyline
            fill="none"
            stroke="url(#waveLine)"
            strokeWidth="1.75"
            points="16,96 52,96 72,88 90,104 110,64 128,92 146,34 160,78 175,44 192,98 214,68 232,94 256,86 304,90"
          />

          {/* Flagged nodes */}
          <circle cx="146" cy="34" r="3.5" fill="#F87171" />
          <circle cx="175" cy="44" r="3" fill="#60A5FA" />
          <circle cx="160" cy="78" r="4" fill="#93C5FD" />
        </svg>

        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[9px] font-mono text-slate-400">
          <span>VECTOR: DEX + MANIFEST</span>
          <span className="text-emerald-400">SHAP ACTIVE</span>
        </div>
      </div>
    </div>
  )
}

export default function LandingPage() {
  const navigate = useNavigate()

  const goToPortal = (section = 'analyze') => {
    navigate(`/login?next=${section}`)
  }

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 font-sans antialiased selection:bg-blue-100 selection:text-[#2C4A8C]">

      {/* ═══ MINIMAL NAVBAR ═══ */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#2C4A8C] flex items-center justify-center text-white font-bold text-xs">
              S
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              ShieldScan <span className="text-[#2C4A8C]">AI</span>
            </span>
          </div>

          <button
            onClick={() => goToPortal('analyze')}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[#2C4A8C] text-white text-xs font-medium hover:bg-[#223A70] transition cursor-pointer"
          >
            Get Started
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* ═══ FULL-WIDTH HERO SECTION ═══ */}
      <section className="relative w-full bg-[#0A132C] text-white border-b border-slate-800 overflow-hidden">
        <div className="absolute inset-0 dark-signal-grid-bg opacity-70 pointer-events-none" />
        <div className="relative z-10 max-w-6xl mx-auto px-6 py-12 md:py-16 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-slate-300 mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Android Threat Intelligence</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-[1.08] text-white mb-4">
              Intelligent APK <br />
              <span className="text-blue-300 font-semibold">Malware Analysis</span>
            </h1>

            <p className="text-sm md:text-base text-slate-300 font-normal leading-relaxed max-w-xl mb-6">
              AI-powered Android malware analysis and banking fraud defense. Turn suspicious apps into evidence your team can act on.
            </p>

            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-300">
              <span className="px-3 py-1 rounded border border-slate-700 bg-slate-900/60">
                96.4% accuracy
              </span>
              <span className="px-3 py-1 rounded border border-slate-700 bg-slate-900/60">
                &lt;10 min turnaround
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 hidden sm:block">
            <HeroSignalMap />
          </div>
        </div>
      </section>

      {/* ═══ TWO WAYS TO BEGIN ═══ */}
      <section className="max-w-4xl mx-auto px-6 pt-12 pb-10">
        <div className="text-center mb-7">
          <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1.5">
            Start an investigation
          </p>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Two ways to begin
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {/* Option 1: Upload APK File */}
          <button
            type="button"
            onClick={() => goToPortal('analyze')}
            className="group text-left bg-white border border-slate-200 rounded-lg p-6 hover:border-[#2C4A8C] transition cursor-pointer flex items-start justify-between gap-4"
          >
            <div>
              <div className="w-9 h-9 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-[#2C4A8C] mb-4 group-hover:bg-[#2C4A8C] group-hover:text-white group-hover:border-[#2C4A8C] transition">
                <Upload className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900 group-hover:text-[#2C4A8C] transition">
                Upload APK File
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Submit an Android package for analysis.
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#2C4A8C] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition flex-shrink-0" />
          </button>

          {/* Option 2: Search Online Threats */}
          <button
            type="button"
            onClick={() => goToPortal('search')}
            className="group text-left bg-white border border-slate-200 rounded-lg p-6 hover:border-[#2C4A8C] transition cursor-pointer flex items-start justify-between gap-4"
          >
            <div>
              <div className="w-9 h-9 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-[#2C4A8C] mb-4 group-hover:bg-[#2C4A8C] group-hover:text-white group-hover:border-[#2C4A8C] transition">
                <Search className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900 group-hover:text-[#2C4A8C] transition">
                Search Online Threats
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Look up known threats and app intelligence.
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#2C4A8C] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition flex-shrink-0" />
          </button>
        </div>
      </section>

      {/* ═══ LIGHT-SERIF STATS BAR ═══ */}
      <section className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {[
            { value: '32,000+', label: 'SAMPLES' },
            { value: '96.4%', label: 'PRECISION' },
            { value: '<10 min', label: 'TURNAROUND' },
            { value: '100%', label: 'STIX 2.1' },
          ].map((stat) => (
            <div key={stat.label} className="py-6 px-4 text-center">
              <p className="font-serif text-3xl md:text-4xl font-normal text-slate-900 tracking-tight">
                {stat.value}
              </p>
              <p className="text-[10px] font-mono tracking-widest text-slate-400 mt-1.5 uppercase">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ FROM SAMPLE TO EVIDENCE WORKFLOW ═══ */}
      <section className="max-w-4xl mx-auto px-6 pt-6 pb-16">
        <div className="flex items-end justify-between border-b border-slate-200 pb-3 mb-6">
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            From sample to evidence
          </h2>
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
            The Analyst Workflow
          </span>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {[
            { step: '01', title: 'Collect', desc: 'Upload an APK or look up a suspicious app.' },
            { step: '02', title: 'Analyze', desc: 'Review model signals and banking fraud indicators.' },
            { step: '03', title: 'Share', desc: 'Package findings as STIX 2.1 for handoff.' },
          ].map((item) => (
            <div key={item.step} className="bg-white border border-slate-200 rounded-lg p-5">
              <span className="text-[10px] font-mono text-[#2C4A8C] font-semibold">
                {item.step}
              </span>
              <h3 className="text-sm font-semibold text-slate-900 mt-2">{item.title}</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ MINIMAL DARK NAVY FOOTER ═══ */}
      <footer className="bg-[#0A132C] text-slate-300 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-[#2C4A8C] flex items-center justify-center text-white font-bold text-[11px]">
              S
            </div>
            <span className="font-semibold text-white">ShieldScan AI</span>
          </div>

          <p className="text-slate-400 text-center">
            Android threat intelligence / Banking fraud defense
          </p>

          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
            SHIELDSCAN AI
          </span>
        </div>
      </footer>

    </div>
  )
}
