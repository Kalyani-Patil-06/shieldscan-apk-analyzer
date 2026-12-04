import { useNavigate } from 'react-router-dom'
import {
  Upload, Search, ArrowRight, ShieldCheck, Cpu
} from 'lucide-react'

export default function LandingPage() {
  const navigate = useNavigate()

  const handleGetStarted = () => {
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-[#1E2022] font-sans antialiased selection:bg-blue-100 selection:text-[#2C4A8C]">
      
      {/* ═══ NAVBAR (Minimal: Logo & Get Started with #2C4A8C) ═══ */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 transition-all">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2C4A8C] flex items-center justify-center text-white font-bold text-sm shadow-sm shadow-[#2C4A8C]/20">
              S
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Shield<span className="text-[#2C4A8C]">Scan</span>
              <span className="text-[11px] font-semibold text-[#2C4A8C] bg-blue-50 px-1.5 py-0.5 rounded ml-1 border border-blue-100">
                AI
              </span>
            </span>
          </div>

          <button
            onClick={handleGetStarted}
            className="px-6 py-2 rounded-full bg-[#2C4A8C] text-white text-xs font-semibold hover:bg-[#233b70] transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer"
          >
            Get Started
          </button>
        </div>
      </header>

      {/* ═══ FULL-WIDTH HERO SECTION ═══ */}
      <section className="relative w-full h-[360px] md:h-[400px] overflow-hidden flex items-center">
        <img 
          src="/hero-bg.png" 
          alt="Cybersecurity Code Background" 
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-[#2C4A8C]/60" />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-400/20 backdrop-blur-md mb-4">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              <span className="text-xs font-medium text-blue-200 tracking-wide">
                Next-Gen Banking Trojan Defense
              </span>
            </div>

            <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight leading-tight mb-3">
              Intelligent APK <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-sky-200 to-indigo-200">
                Malware Analysis
              </span>
            </h1>

            <p className="text-sm md:text-base text-slate-300 font-normal leading-relaxed max-w-xl mb-6">
              Automated reverse engineering, behavioral dynamic sandboxing, and GenAI-powered risk scoring specifically tailored for banking fraud prevention.
            </p>

            <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-300">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>96.4% Detection Accuracy</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-blue-400" />
                <span>Under 10 Min Turnaround</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ 2 PRIMARY OPTIONS DIRECTLY BELOW HERO (Balanced Width & Centered) ═══ */}
      <main className="max-w-4xl mx-auto px-6 pt-12 pb-16">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Choose Analysis Mode</h2>
          <p className="text-xs text-slate-500 mt-1">Select how you want to inspect suspicious applications</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          
          {/* OPTION 1: Upload APK */}
          <div
            onClick={handleGetStarted}
            className="group relative bg-white border border-slate-200/90 rounded-2xl p-7 hover:border-[#2C4A8C]/50 hover:shadow-xl hover:shadow-[#2C4A8C]/5 transition-all duration-300 cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#2C4A8C] mb-5 group-hover:bg-[#2C4A8C] group-hover:text-white transition-all duration-200 shadow-sm">
                <Upload className="w-5 h-5" />
              </div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#2C4A8C] transition-colors">
                  Upload APK File
                </h3>
                <span className="text-[11px] font-medium px-2.5 py-0.5 bg-slate-100 text-slate-600 rounded-full border border-slate-200">
                  Direct Upload
                </span>
              </div>
              <p className="text-sm text-slate-500 leading-relaxed">
                Upload an Android package (.apk) directly for decompilation, permission mapping, and automated static-dynamic evaluation.
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 group-hover:text-[#2C4A8C] transition-colors">
                Supports up to 100MB
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2C4A8C] group-hover:translate-x-1 transition-transform">
                Proceed to Upload <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* OPTION 2: Search Online */}
          <div
            onClick={handleGetStarted}
            className="group relative bg-white border border-slate-200/90 rounded-2xl p-7 hover:border-[#2C4A8C]/50 hover:shadow-xl hover:shadow-[#2C4A8C]/5 transition-all duration-300 cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 mb-5 group-hover:bg-[#2C4A8C] group-hover:text-white transition-all duration-200 shadow-sm">
                <Search className="w-5 h-5" />
              </div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#2C4A8C] transition-colors">
                  Search Threat Intel
                </h3>
                <span className="text-[11px] font-medium px-2.5 py-0.5 bg-slate-100 text-slate-600 rounded-full border border-slate-200">
                  Online Database
                </span>
              </div>
              <p className="text-sm text-slate-500 leading-relaxed">
                Query public threat intelligence, repositories, and feeds by package identifier, app name, or cryptographic hash (SHA-256 / MD5).
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 group-hover:text-[#2C4A8C] transition-colors">
                Live Global Feeds
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2C4A8C] group-hover:translate-x-1 transition-transform">
                Search Repository <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

        </div>
      </main>

      {/* ═══ STATS BANNER (Symmetric, Centered, Project-Specific Metrics) ═══ */}
      <section className="bg-[#F8F9FA] border-y border-slate-200/60 py-20">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0">
            
            {/* Stat 1: Dataset Samples */}
            <div className="text-center px-4">
              <p className="text-3xl md:text-4xl font-normal text-slate-900 font-serif tracking-tight">
                32,000+
              </p>
              <p className="text-xs text-slate-400 font-normal mt-2 leading-relaxed">
                Malware samples trained
              </p>
            </div>

            {/* Stat 2: Accuracy */}
            <div className="text-center px-4 lg:border-l lg:border-slate-200/70">
              <p className="text-3xl md:text-4xl font-normal text-slate-900 font-serif tracking-tight">
                96.4%
              </p>
              <p className="text-xs text-slate-400 font-normal mt-2 leading-relaxed">
                Detection precision
              </p>
            </div>

            {/* Stat 3: Turnaround Time */}
            <div className="text-center px-4 lg:border-l lg:border-slate-200/70">
              <p className="text-3xl md:text-4xl font-normal text-slate-900 font-serif tracking-tight">
                &lt; 10 min
              </p>
              <p className="text-xs text-slate-400 font-normal mt-2 leading-relaxed">
                Automated triage turnaround
              </p>
            </div>

            {/* Stat 4: STIX / CERT-In compliance */}
            <div className="text-center px-4 lg:border-l lg:border-slate-200/70">
              <p className="text-3xl md:text-4xl font-normal text-slate-900 font-serif tracking-tight">
                100%
              </p>
              <p className="text-xs text-slate-400 font-normal mt-2 leading-relaxed">
                STIX 2.1 &amp; TAXII ready
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* ═══ DARK NAVY FOOTER ═══ */}
      <footer className="bg-[#0F172A] text-slate-400 py-14 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8 mb-10 pb-10 border-b border-slate-800 text-xs">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-[#2C4A8C] flex items-center justify-center text-white font-bold text-xs">
                  S
                </div>
                <span className="text-base font-bold text-white tracking-tight">
                  Shield<span className="text-blue-400">Scan</span> AI
                </span>
              </div>
              <p className="text-slate-400 max-w-sm leading-relaxed mb-4">
                Generative AI-Powered APK Malware Analysis & Risk Scoring Platform. Built for Bank of India × IIT Hyderabad Banking Hackathon (Problem Statement 1).
              </p>
              <div className="flex items-center gap-2 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Active Threat Intelligence Feeds</span>
              </div>
            </div>

            <div>
              <h5 className="text-white font-semibold uppercase tracking-wider mb-3">Core Modules</h5>
              <ul className="space-y-2 text-slate-400">
                <li>Static Bytecode Decompiler</li>
                <li>Dynamic Sandbox Instrumentation</li>
                <li>XGBoost & SHAP Explainability</li>
                <li>Gemini GenAI Multi-View Reports</li>
              </ul>
            </div>

            <div>
              <h5 className="text-white font-semibold uppercase tracking-wider mb-3">Institutional Links</h5>
              <ul className="space-y-2 text-slate-400">
                <li>Bank of India Cyber Cell</li>
                <li>IIT Hyderabad Research</li>
                <li>CERT-In Guidelines Compliance</li>
                <li>STIX 2.1 Threat Intel Standards</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>© 2026 ShieldScan AI. All rights reserved.</p>
            <p>Designed for Academic & Enterprise Security Research</p>
          </div>
        </div>
      </footer>

    </div>
  )
}
