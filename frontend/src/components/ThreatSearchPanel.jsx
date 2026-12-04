import { useState } from 'react'
import axios from 'axios'
import {
  Search, ArrowRight, Loader2, ShieldAlert, ShieldCheck,
  AlertTriangle, ExternalLink, Globe, CheckCircle2, Database
} from 'lucide-react'

const SAMPLE_QUERIES = [
  { label: 'Fake BOI Trojan', query: 'com.boi.rewards.giftpass.trojan' },
  { label: 'Official SBI YONO', query: 'com.sbi.lotusintouch' },
  { label: 'Sample SHA-256', query: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08' },
  { label: 'C2 IP Lookup', query: '185.220.101.42' },
]

function VerdictBadge({ verdict }) {
  const styles = {
    VERIFIED_OFFICIAL: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CRITICAL: 'bg-red-50 text-red-700 border-red-200',
    HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
    MEDIUM: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  }
  return (
    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${styles[verdict] || styles.LOW}`}>
      {verdict === 'VERIFIED_OFFICIAL' ? 'VERIFIED OFFICIAL APP' : verdict}
    </span>
  )
}

function StatusPill({ status }) {
  if (status === 'MATCHED') {
    return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">MATCHED</span>
  }
  if (status === 'LISTED' || status === 'CLEAN') {
    return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">{status}</span>
  }
  if (status === 'NOT_FOUND') {
    return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">NOT ON PLAY STORE</span>
  }
  if (status === 'KEY_NOT_SET') {
    return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">API KEY OPTIONAL</span>
  }
  return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">{status}</span>
}

export default function ThreatSearchPanel({ onOpenReport, compact = false }) {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const runSearch = async (targetQuery) => {
    const q = (targetQuery ?? query).trim()
    if (!q || q.length < 2) {
      setError('Please enter at least 2 characters (package name, hash, IP, or bank keyword).')
      return
    }
    setQuery(q)
    setLoading(true)
    setError(null)
    try {
      const res = await axios.get('/search_threat', { params: { q } })
      setResult(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Online threat search failed. Check backend.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    runSearch()
  }

  return (
    <div className="space-y-5">
      <div className={`bg-white border border-slate-200/80 rounded-2xl ${compact ? 'p-6' : 'p-8'} shadow-2xs`}>
        <div className="max-w-2xl mx-auto">
          {!compact && (
            <div className="text-center mb-5">
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center mx-auto mb-3 text-[#2C4A8C]">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Search Online Threats &amp; App Legitimacy</h3>
              <p className="text-xs text-slate-400 mt-1">
                Verify Android packages against Google Play Store, Official Bank Registry, AlienVault OTX, and local threat intelligence
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter package ID (com.sbi.lotusintouch), SHA-256 hash, IP, or keyword..."
                className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-200 text-xs text-slate-700
                  focus:outline-none focus:ring-2 focus:ring-[#2C4A8C]/20 focus:border-[#2C4A8C] transition
                  placeholder:text-slate-400 bg-slate-50 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-[#2C4A8C] text-white rounded-lg text-xs font-semibold
                hover:bg-[#233b70] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <>Search Online <ArrowRight className="w-3.5 h-3.5" /></>}
            </button>
          </form>

          {/* Quick Test Queries */}
          <div className="flex flex-wrap items-center gap-1.5 mt-3 text-[11px]">
            <span className="text-slate-400 font-medium mr-1">Try sample:</span>
            {SAMPLE_QUERIES.map((item) => (
              <button
                key={item.query}
                type="button"
                onClick={() => runSearch(item.query)}
                className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-[#2C4A8C] border border-slate-200/80 transition cursor-pointer font-medium"
              >
                {item.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-lg text-xs">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Live Search Results */}
      {result && (
        <div className="space-y-4">
          {/* Verdict Summary */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Online Threat Intelligence Verdict ({result.query_type})
                  </span>
                  <VerdictBadge verdict={result.verdict} />
                </div>
                <p className="text-sm font-mono font-bold text-slate-900 break-all">{result.query}</p>
              </div>
              <div className="text-left sm:text-right flex-shrink-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Threat Score</p>
                <p className={`text-2xl font-black ${
                  result.risk_score >= 80 ? 'text-red-600'
                  : result.risk_score >= 60 ? 'text-orange-600'
                  : result.risk_score <= 20 ? 'text-emerald-600'
                  : 'text-slate-800'
                }`}>
                  {result.risk_score}/100
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed mb-4">{result.summary}</p>

            {/* Official Registry & Play Store Banner */}
            {result.official_verification && (
              <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                result.official_verification.impersonation_detected
                  ? 'bg-red-50/70 border-red-200 text-red-800'
                  : result.official_verification.status === 'OFFICIAL_WHITELISTED'
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}>
                {result.official_verification.impersonation_detected ? (
                  <ShieldAlert className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                ) : result.official_verification.status === 'OFFICIAL_WHITELISTED' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold">Official Indian Banking Registry: {result.official_verification.status.replace(/_/g, ' ')}</p>
                  <p className="text-[11px] mt-0.5">{result.official_verification.message}</p>
                </div>
              </div>
            )}
          </div>

          {/* Sources Checked Grid */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
              Intelligence Sources Queried
            </h4>
            <div className="divide-y divide-slate-100">
              {result.sources_checked.map((src, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{src.source}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{src.detail}</p>
                  </div>
                  <StatusPill status={src.status} />
                </div>
              ))}
            </div>
          </div>

          {/* Local Repository Matches */}
          {result.local_matches && result.local_matches.length > 0 && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
              <div className="flex items-center gap-2 mb-3">
                <Database className="w-4 h-4 text-[#2C4A8C]" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Matching Analyzed APKs in ShieldScan DB
                </h4>
              </div>
              <div className="divide-y divide-slate-100">
                {result.local_matches.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{m.name}</p>
                      <p className="text-[11px] text-slate-400 font-mono">{m.pkg}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        m.risk >= 80 ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        Risk: {m.risk}/100
                      </span>
                      {onOpenReport && m.file_id && (
                        <button
                          onClick={() => onOpenReport(m.file_id)}
                          className="px-3 py-1 bg-[#2C4A8C] text-white rounded text-[11px] font-semibold hover:bg-[#233b70] transition cursor-pointer"
                        >
                          Open Report →
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Direct External OSINT Links */}
          {result.osint_links && result.osint_links.length > 0 && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">External OSINT Portals:</span>
              <div className="flex flex-wrap gap-2">
                {result.osint_links.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 text-xs font-semibold text-[#2C4A8C] transition"
                  >
                    {link.label}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
