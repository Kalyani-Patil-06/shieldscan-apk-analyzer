import { useState } from 'react'
import axios from 'axios'
import {
  Search, Loader2, ArrowUpRight, ShieldCheck, ShieldAlert,
  AlertTriangle, ExternalLink, CheckCircle2, Info
} from 'lucide-react'

const SAMPLE_QUERIES = [
  'com.boi.rewards.giftpass.trojan',
  'com.sbi.lotusintouch',
  '185.220.101.42',
]

function getVerdictStyle(verdict) {
  if (verdict === 'VERIFIED_OFFICIAL') {
    return { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: ShieldCheck, label: 'VERIFIED OFFICIAL' }
  }
  if (verdict === 'CRITICAL') {
    return { badge: 'bg-red-50 text-red-700 border-red-200', icon: ShieldAlert, label: 'CRITICAL RISK' }
  }
  if (verdict === 'HIGH') {
    return { badge: 'bg-orange-50 text-orange-700 border-orange-200', icon: AlertTriangle, label: 'HIGH RISK' }
  }
  if (verdict === 'MEDIUM') {
    return { badge: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertTriangle, label: 'MEDIUM RISK' }
  }
  return { badge: 'bg-slate-100 text-slate-700 border-slate-200', icon: Info, label: 'LOW / UNFLAGGED' }
}

function getSourceDot(status) {
  if (status === 'MATCHED' || status === 'NOT_FOUND') return { dot: 'bg-red-500', text: 'text-red-700', label: status }
  if (status === 'LISTED' || status === 'CLEAN') return { dot: 'bg-emerald-500', text: 'text-emerald-700', label: status }
  if (status === 'KEY_NOT_SET') return { dot: 'bg-amber-500', text: 'text-amber-700', label: 'Key optional' }
  return { dot: 'bg-slate-400', text: 'text-slate-600', label: status }
}

export default function ThreatSearchPanel({ onOpenReport, initialQuery = '' }) {
  const [query, setQuery] = useState(initialQuery)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const runSearch = async (targetQuery) => {
    const q = (targetQuery ?? query).trim()
    if (q.length < 2) {
      setError('Please enter at least 2 characters (package ID, SHA-256 hash, IP, or bank name).')
      return
    }
    setQuery(q)
    setError(null)
    setLoading(true)
    try {
      const res = await axios.get('/search_threat', { params: { q } })
      setResult(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Online threat lookup failed.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    runSearch(query)
  }

  const style = result ? getVerdictStyle(result.verdict) : null
  const VerdictIcon = style?.icon

  // Default 3-card sources preview before search, or live values after search
  const defaultSources = [
    { name: 'Play Store', desc: 'Listing and developer metadata', status: 'Available', dot: 'bg-emerald-500', text: 'text-emerald-700' },
    { name: 'Bank Registry', desc: 'Registered banking brand references', status: 'Synced', dot: 'bg-emerald-500', text: 'text-emerald-700' },
    { name: 'OSINT Feed', desc: 'Public reports and community signals', status: 'Receiving', dot: 'bg-emerald-500', text: 'text-emerald-700' },
  ]

  return (
    <div className="space-y-5">
      {/* Main Search Card */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-slate-900">Online Threat Search</h3>
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
            Play Store · Bank Registry · OTX · Local DB
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search package name, SHA-256 hash, C2 IP, or bank app..."
              className="w-full pl-8 pr-3 py-2 rounded-md border border-slate-200 text-xs text-slate-800 bg-[#FAFAFB] focus:bg-white focus:outline-none focus:border-[#2C4A8C] transition placeholder:text-slate-400"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-[#2C4A8C] text-white rounded-md text-xs font-medium hover:bg-[#223A70] transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>{loading ? 'Searching...' : 'Search'}</span>
          </button>
        </form>

        {/* Quick sample pills */}
        <div className="flex flex-wrap items-center gap-1.5 mt-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mr-1">Samples:</span>
          {SAMPLE_QUERIES.map((sq) => (
            <button
              key={sq}
              type="button"
              onClick={() => runSearch(sq)}
              className="px-2 py-0.5 text-[11px] font-mono bg-[#FAFAFB] hover:bg-blue-50 text-slate-600 hover:text-[#2C4A8C] border border-slate-200 rounded transition cursor-pointer"
            >
              {sq}
            </button>
          ))}
        </div>

        {/* 3-Column Search Sources Grid */}
        <div className="mt-5 pt-4 border-t border-slate-200">
          <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-3">
            Search sources
          </p>

          {!result ? (
            <div className="grid sm:grid-cols-3 gap-3">
              {defaultSources.map((src) => (
                <div key={src.name} className="border border-slate-200 rounded-md p-3.5 bg-[#FAFAFB]/70">
                  <p className="text-xs font-semibold text-slate-900">{src.name}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 mb-2.5">{src.desc}</p>
                  <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${src.text}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${src.dot}`} />
                    {src.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(result.sources_checked || []).map((src, i) => {
                const badge = getSourceDot(src.status)
                return (
                  <div key={i} className="border border-slate-200 rounded-md p-3.5 bg-[#FAFAFB]/70 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{src.source}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 mb-2.5 leading-relaxed">{src.detail}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${badge.text}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                      {badge.label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 px-4 py-2.5 rounded-md text-xs">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search Verdict & Results */}
      {result && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-md border border-slate-200 bg-[#FAFAFB] flex items-center justify-center flex-shrink-0">
                  <VerdictIcon className="w-4 h-4 text-slate-800" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border uppercase ${style.badge}`}>
                      {style.label}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">
                      TYPE: {result.query_type}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1.5 font-mono break-all">
                    {result.query}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{result.summary}</p>

                  {result.official_verification?.official_packages?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {result.official_verification.official_packages.map((p) => (
                        <span key={p} className="inline-flex items-center gap-1 text-[11px] font-mono bg-blue-50 text-[#2C4A8C] border border-blue-200 px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3" /> {p}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="border border-slate-200 rounded-md px-4 py-2.5 text-center bg-[#FAFAFB] flex-shrink-0 min-w-[100px]">
                <p className="text-[9px] font-mono uppercase tracking-widest text-slate-400">Risk score</p>
                <p className="font-serif text-3xl text-slate-900 leading-tight mt-0.5">
                  {result.risk_score}<span className="text-xs font-sans text-slate-400">/100</span>
                </p>
              </div>
            </div>

            {/* External OSINT Portals */}
            {result.osint_links?.length > 0 && (
              <div className="mt-4 pt-3.5 border-t border-slate-200 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mr-1">
                  External lookup:
                </span>
                {result.osint_links.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-[#FAFAFB] hover:border-[#2C4A8C] hover:text-[#2C4A8C] text-[11px] font-medium text-slate-700 transition"
                  >
                    {link.label}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Matching threat records */}
          {result.local_matches?.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-semibold text-slate-900">Matching threat records</h4>
                <span className="text-[10px] font-mono text-slate-400">
                  {result.local_matches.length} record(s)
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {result.local_matches.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{m.name}</p>
                      <p className="text-[11px] text-slate-400 font-mono">{m.pkg}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-slate-500 hidden sm:inline">{m.family}</span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold border ${
                        m.risk >= 80 ? 'bg-red-50 text-red-700 border-red-200' : m.risk >= 60 ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        {m.risk}/100
                      </span>
                      {onOpenReport && m.file_id && (
                        <button
                          type="button"
                          onClick={() => onOpenReport(m.file_id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#2C4A8C] hover:underline cursor-pointer"
                        >
                          Inspect
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
