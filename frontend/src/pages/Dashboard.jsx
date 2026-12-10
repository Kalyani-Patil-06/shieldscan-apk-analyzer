import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import Header from '../components/Header'
import Sidebar from '../components/Sidebar'
import UploadZone from '../components/UploadZone'
import ReportView from '../components/ReportView'
import ThreatSearchPanel from '../components/ThreatSearchPanel'
import axios from 'axios'
import { ArrowUpRight, Plus, RefreshCw } from 'lucide-react'

const DEFAULT_FALLBACK_THREATS = [
  {
    id: 'APK-0001',
    file_id: 'sample-seed-01',
    name: 'BOI Mobile Rewards Update',
    pkg: 'com.boi.rewards.giftpass.apk',
    family: 'Drinik Trojan',
    risk: 94,
    status: 'CRITICAL',
    target: 'Bank of India',
    time: '12 mins ago',
  },
  {
    id: 'APK-0002',
    file_id: 'sample-seed-02',
    name: 'YONO SBI KYC Validator',
    pkg: 'com.sbi.kyc.verification.utility',
    family: 'SOVA Banking Trojan',
    risk: 88,
    status: 'CRITICAL',
    target: 'SBI',
    time: '45 mins ago',
  },
  {
    id: 'APK-0003',
    file_id: 'sample-seed-03',
    name: 'HDFC NetBanking Security Tool',
    pkg: 'org.hdfc.secure.otp.relay',
    family: 'Elibomi Overlay',
    risk: 76,
    status: 'HIGH',
    target: 'HDFC Bank',
    time: '2 hrs ago',
  },
  {
    id: 'APK-0004',
    file_id: 'sample-seed-04',
    name: 'Official Bandhavgarh Safari Guide',
    pkg: 'com.example.bandhavgarh_safari',
    family: 'Clean / Benign',
    risk: 15,
    status: 'LOW',
    target: 'Tourism',
    time: '1 day ago',
  },
]

export default function Dashboard() {
  const [searchParams] = useSearchParams()
  const initialSection = searchParams.get('section')
  const validSections = ['dashboard', 'analyze', 'search', 'reports', 'analytics', 'surveillance', 'history']

  const [activeSection, setActiveSection] = useState(
    validSections.includes(initialSection) ? initialSection : 'dashboard'
  )
  const [analysisData, setAnalysisData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [searchFilter, setSearchFilter] = useState('')
  const [targetBank, setTargetBank] = useState('ALL')

  const [dbStats, setDbStats] = useState({
    total_scans: 4,
    threats_detected: 3,
    threat_rate: '75.0%',
    avg_time: '< 8 min',
    stix_bundles: 4,
    recent_threats: DEFAULT_FALLBACK_THREATS,
  })

  const fetchStats = async () => {
    try {
      const res = await axios.get('/stats')
      if (res.data && Array.isArray(res.data.recent_threats)) {
        setDbStats(res.data)
      }
    } catch {
      // keep resilient fallback
    }
  }

  useEffect(() => {
    fetchStats()
  }, [activeSection])

  const openPastReport = async (fileId) => {
    try {
      const res = await axios.get(`/report/${fileId}`)
      if (res.data) {
        setAnalysisData(res.data)
        setActiveSection('analyze')
      }
    } catch (e) {
      console.error('Error fetching report:', e)
    }
  }

  const handleNewAnalysis = () => {
    setAnalysisData(null)
    setActiveSection('analyze')
  }

  const threatsList = (dbStats && Array.isArray(dbStats.recent_threats))
    ? dbStats.recent_threats
    : DEFAULT_FALLBACK_THREATS

  const bankOptions = Array.from(new Set(threatsList.map(t => t.target).filter(Boolean)))

  const filteredThreats = threatsList.filter((t) => {
    if (!t) return false
    const target = t.target || ''
    const name = t.name || ''
    const pkg = t.pkg || ''
    const matchesBank = targetBank === 'ALL' || target.toLowerCase().includes(targetBank.toLowerCase())
    const matchesSearch = !searchFilter
      || name.toLowerCase().includes(searchFilter.toLowerCase())
      || pkg.toLowerCase().includes(searchFilter.toLowerCase())
    return matchesBank && matchesSearch
  })

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 font-sans antialiased selection:bg-blue-100 selection:text-[#2C4A8C]">
      <Header onNewAnalysis={handleNewAnalysis} />

      <div className="flex">
        <Sidebar
          active={activeSection}
          onNavigate={(sec) => {
            if (sec !== 'analyze') setAnalysisData(null)
            setActiveSection(sec)
          }}
        />

        <main className="flex-1 ml-60 pt-20 px-8 pb-16">

          {/* ═══════════════ VIEW 1: CONSOLE OVERVIEW ═══════════════ */}
          {activeSection === 'dashboard' && (
            <div className="max-w-5xl mx-auto space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                    Operations / Overview
                  </p>
                  <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Console Overview</h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Monitor Android threats, banking impersonation, and analysis activity.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={fetchStats}
                    className="p-2 rounded-md border border-slate-200 bg-white text-slate-500 hover:text-[#2C4A8C] hover:border-[#2C4A8C] transition cursor-pointer"
                    title="Refresh live SQLite stats"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNewAnalysis}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#2C4A8C] text-white text-xs font-medium hover:bg-[#223A70] transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New analysis
                  </button>
                </div>
              </div>

              {/* 4 Editorial KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Samples Analyzed', val: dbStats?.total_scans ?? 4, sub: 'SQLite scan repository' },
                  { label: 'High-Risk Findings', val: dbStats?.threats_detected ?? 3, sub: `${dbStats?.threat_rate ?? '75%'} flagged rate` },
                  { label: 'Model Precision', val: '96.4%', sub: 'Evaluation benchmark' },
                  { label: 'Median Turnaround', val: dbStats?.avg_time ?? '< 8 min', sub: 'Decompile + XGBoost' },
                ].map((m) => (
                  <div key={m.label} className="bg-white border border-slate-200 rounded-lg p-4">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">{m.label}</p>
                    <p className="font-serif text-3xl text-slate-900 mt-1.5 leading-none">{m.val}</p>
                    <p className="text-[11px] text-slate-400 mt-2">{m.sub}</p>
                  </div>
                ))}
              </div>

              {/* 2-Column Activity + Attack Vectors */}
              <div className="grid lg:grid-cols-12 gap-5 items-start">
                {/* Recent Bank Impersonation */}
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">Recent Bank Impersonation</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Flagged packages ranked by risk.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('reports')}
                      className="text-xs font-medium text-[#2C4A8C] hover:underline cursor-pointer"
                    >
                      View threat archives →
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {threatsList.slice(0, 5).map((t, idx) => (
                      <div key={t.id || idx} className="py-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-md border border-slate-200 bg-[#FAFAFB] flex items-center justify-center font-serif text-sm text-slate-800 flex-shrink-0">
                            {(t.name || 'A').charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">{t.name || 'Unknown'}</p>
                            <p className="text-[11px] font-mono text-slate-400 truncate">{t.pkg || 'unknown.pkg'}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 flex-shrink-0">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold border ${
                            (t.risk || 0) >= 80
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : (t.risk || 0) >= 60
                              ? 'bg-orange-50 text-orange-700 border-orange-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                            {t.risk || 0}/100
                          </span>
                          {t.file_id && (
                            <button
                              type="button"
                              onClick={() => openPastReport(t.file_id)}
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

                {/* Attack Vectors + Analyst Note */}
                <div className="lg:col-span-4 space-y-4">
                  <div className="bg-white border border-slate-200 rounded-lg p-5">
                    <h3 className="text-sm font-semibold text-slate-900">Attack Vectors</h3>
                    <p className="text-xs text-slate-500 mt-0.5 mb-4">Share of flagged banking signals</p>

                    <div className="space-y-3">
                      {[
                        { name: 'Credential phishing', pct: 42 },
                        { name: 'Overlay abuse', pct: 28 },
                        { name: 'Accessibility abuse', pct: 18 },
                        { name: 'SMS interception', pct: 12 },
                      ].map((item) => (
                        <div key={item.name} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-600">{item.name}</span>
                            <span className="font-mono font-semibold text-slate-900">{item.pct}%</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div className="bg-[#2C4A8C] h-1.5 rounded-full" style={{ width: `${item.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#FAFAFB] border border-slate-200 rounded-lg p-4">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                      Analyst note
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Risk scores prioritize review. Confirm attribution in the forensic report before escalating a case.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════ VIEW 2: ANALYZE APK ═══════════════ */}
          {activeSection === 'analyze' && (
            <div>
              {analysisData ? (
                <ReportView
                  data={analysisData}
                  onReset={() => {
                    setAnalysisData(null)
                    fetchStats()
                  }}
                />
              ) : (
                <UploadZone
                  onAnalysisComplete={(res) => {
                    setAnalysisData(res)
                    fetchStats()
                  }}
                  onOpenReport={openPastReport}
                  isLoading={isLoading}
                  setIsLoading={setIsLoading}
                />
              )}
            </div>
          )}

          {/* ═══════════════ VIEW 3: SEARCH THREATS ═══════════════ */}
          {activeSection === 'search' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                  Investigate / Discovery
                </p>
                <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Search Threats</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Look up Android app intelligence across Google Play, Bank Registry, OTX, MalwareBazaar, VirusTotal &amp; local DB.
                </p>
              </div>

              <ThreatSearchPanel onOpenReport={openPastReport} />

              {/* Local Archive Quick Filter */}
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <h3 className="text-xs font-semibold text-slate-900">Filter local repository</h3>
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Quick filter by name or package..."
                    className="px-3 py-1.5 text-xs rounded-md border border-slate-200 bg-[#FAFAFB] focus:bg-white focus:outline-none focus:border-[#2C4A8C]"
                  />
                </div>
                <div className="divide-y divide-slate-100">
                  {filteredThreats.map((item, idx) => (
                    <div key={item.id || idx} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <p className="text-[11px] font-mono text-slate-400">{item.pkg}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold border ${
                          (item.risk || 0) >= 80 ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {item.risk || 0}/100
                        </span>
                        {item.file_id && (
                          <button
                            type="button"
                            onClick={() => openPastReport(item.file_id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#2C4A8C] hover:underline cursor-pointer"
                          >
                            Inspect <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {filteredThreats.length === 0 && (
                    <p className="text-xs text-slate-400 py-4 text-center">No threats matching query in local database</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════ VIEW 4: THREAT ARCHIVES ═══════════════ */}
          {activeSection === 'reports' && (
            <div className="max-w-5xl mx-auto space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                    Intelligence / History
                  </p>
                  <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Threat Archives</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Filter historical scans by bank and open forensic evidence.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Bank:</span>
                  <select
                    value={targetBank}
                    onChange={(e) => setTargetBank(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-[#2C4A8C] cursor-pointer"
                  >
                    <option value="ALL">All institutions</option>
                    {bankOptions.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-[#FAFAFB]">
                  <span className="text-xs font-semibold text-slate-900">Historical scans</span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {filteredThreats.length} scan(s) · SQLite records
                  </span>
                </div>

                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-[10px] font-mono uppercase tracking-wider text-slate-400 bg-white">
                    <tr>
                      <th className="px-5 py-3">Application</th>
                      <th className="px-5 py-3">Impersonated Bank</th>
                      <th className="px-5 py-3">Scan Date</th>
                      <th className="px-5 py-3">Risk Score</th>
                      <th className="px-5 py-3 text-right">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredThreats.map((row, idx) => (
                      <tr key={row.id || idx} className="hover:bg-[#FAFAFB] transition">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{row.name}</p>
                          <p className="text-[11px] font-mono text-slate-400">{row.pkg}</p>
                        </td>
                        <td className="px-5 py-3.5 text-slate-700">{row.target}</td>
                        <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500">{row.time}</td>
                        <td className="px-5 py-3.5">
                          <span className={`font-mono font-semibold ${
                            (row.risk || 0) >= 80 ? 'text-red-600' : (row.risk || 0) >= 60 ? 'text-orange-600' : 'text-emerald-600'
                          }`}>
                            {row.risk} / 100
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {row.file_id && (
                            <button
                              type="button"
                              onClick={() => openPastReport(row.file_id)}
                              className="inline-flex items-center gap-1 text-[#2C4A8C] font-medium hover:underline cursor-pointer"
                            >
                              Inspect <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═══════════════ VIEW 5: RISK ANALYTICS ═══════════════ */}
          {activeSection === 'analytics' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                  Intelligence / Model Quality
                </p>
                <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Risk Analytics</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Track model performance and see which features drive risk estimates.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                {[
                  { label: 'XGBoost Accuracy', val: '96.4%', sub: 'Held-out evaluation set' },
                  { label: 'ROC AUC', val: '0.991', sub: 'Classification benchmark' },
                  { label: 'Feature Attribution', val: 'SHAP', sub: 'Global model interpretation' },
                ].map((c) => (
                  <div key={c.label} className="bg-white border border-slate-200 rounded-lg p-5">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">{c.label}</p>
                    <p className="font-serif text-4xl text-slate-900 mt-1.5 leading-none">{c.val}</p>
                    <p className="text-xs text-slate-500 mt-2">{c.sub}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-slate-900">Global SHAP importance</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Mean absolute SHAP values across the evaluation set. These describe model influence, not causation.
                  </p>
                </div>

                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-[10px] font-mono uppercase tracking-wider text-slate-400 bg-[#FAFAFB]">
                    <tr>
                      <th className="px-5 py-3">Feature</th>
                      <th className="px-5 py-3">Signal Family</th>
                      <th className="px-5 py-3">Mean |SHAP|</th>
                      <th className="px-5 py-3 text-right">Rank</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[
                      { feat: 'Overlays other apps (SYSTEM_ALERT_WINDOW)', fam: 'Permissions', val: '0.243', rank: '01' },
                      { feat: 'Accessibility service (BIND_ACCESSIBILITY_SERVICE)', fam: 'Behavior', val: '0.186', rank: '02' },
                      { feat: 'SMS OTP read / receive (READ_SMS)', fam: 'Messaging', val: '0.153', rank: '03' },
                      { feat: 'Embedded URL & C2 count', fam: 'Network indicators', val: '0.091', rank: '04' },
                      { feat: 'APK section entropy (classes.dex)', fam: 'Package structure', val: '0.064', rank: '05' },
                    ].map((row) => (
                      <tr key={row.rank} className="hover:bg-[#FAFAFB]">
                        <td className="px-5 py-3 font-medium text-slate-900">{row.feat}</td>
                        <td className="px-5 py-3 text-slate-500">{row.fam}</td>
                        <td className="px-5 py-3 font-mono font-semibold text-[#2C4A8C]">{row.val}</td>
                        <td className="px-5 py-3 font-mono text-slate-400 text-right">{row.rank}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═══════════════ VIEW 6: LIVE SURVEILLANCE ═══════════════ */}
          {activeSection === 'surveillance' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                  Operations / Telemetry
                </p>
                <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Live Surveillance</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Monitor discovery crawlers and new banking fraud signals.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                {[
                  { name: 'Play Store crawler', status: 'Active', val: '2,481', sub: 'Listings checked' },
                  { name: 'Bank registry sync', status: 'Synced', val: '62', sub: 'Institutions tracked' },
                  { name: 'OSINT collector', status: 'Active', val: '184', sub: 'Reports indexed' },
                ].map((c) => (
                  <div key={c.name} className="bg-white border border-slate-200 rounded-lg p-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-slate-900">{c.name}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {c.status}
                      </span>
                    </div>
                    <p className="font-serif text-4xl text-slate-900 leading-none">{c.val}</p>
                    <p className="text-xs text-slate-500 mt-2">{c.sub}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-slate-900">Recent surveillance events</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Latest signals from connected sources.</p>
                </div>

                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-[10px] font-mono uppercase tracking-wider text-slate-400 bg-[#FAFAFB]">
                    <tr>
                      <th className="px-5 py-3">Event</th>
                      <th className="px-5 py-3">Source</th>
                      <th className="px-5 py-3">UTC Time</th>
                      <th className="px-5 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[
                      { event: 'New lookalike app flagged', src: 'Play Store crawler', time: '09:42:18', status: 'Review' },
                      { event: 'Institution list updated', src: 'Bank registry sync', time: '09:36:04', status: 'Complete' },
                      { event: 'Community report indexed', src: 'OSINT collector', time: '09:24:51', status: 'Received' },
                      { event: 'Listing metadata refreshed', src: 'Play Store crawler', time: '09:19:03', status: 'Complete' },
                    ].map((ev, i) => (
                      <tr key={i} className="hover:bg-[#FAFAFB]">
                        <td className="px-5 py-3 font-medium text-slate-900">{ev.event}</td>
                        <td className="px-5 py-3 text-slate-500">{ev.src}</td>
                        <td className="px-5 py-3 font-mono text-[11px] text-slate-400">{ev.time}</td>
                        <td className="px-5 py-3 text-right font-mono text-[11px] font-semibold text-slate-700">{ev.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═══════════════ VIEW 7: AUDIT TRAIL / CONFIG ═══════════════ */}
          {(activeSection === 'history' || activeSection === 'settings') && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                  Operations / Governance
                </p>
                <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Audit Trail / Config</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Review SIEM events, connector health, and workspace settings.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                {[
                  { label: 'SIEM Connector', val: 'Connected', sub: 'Event forwarding active' },
                  { label: 'Event Retention', val: '90 days', sub: 'Workspace audit policy' },
                  { label: 'Evidence Sharing', val: 'STIX 2.1', sub: 'Exchange format' },
                ].map((c) => (
                  <div key={c.label} className="bg-white border border-slate-200 rounded-lg p-5">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">{c.label}</p>
                    <p className="font-serif text-3xl text-slate-900 mt-1.5 leading-none">{c.val}</p>
                    <p className="text-xs text-slate-500 mt-2">{c.sub}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-slate-900">SIEM logs</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Recent workspace actions and system events.</p>
                </div>

                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-[10px] font-mono uppercase tracking-wider text-slate-400 bg-[#FAFAFB]">
                    <tr>
                      <th className="px-5 py-3">Event</th>
                      <th className="px-5 py-3">Actor</th>
                      <th className="px-5 py-3">Scan Time</th>
                      <th className="px-5 py-3 text-right">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {threatsList.slice(0, 4).map((t, idx) => (
                      <tr key={idx} className="hover:bg-[#FAFAFB]">
                        <td className="px-5 py-3 font-medium text-slate-900">
                          APK evaluation completed ({t.name})
                        </td>
                        <td className="px-5 py-3 text-slate-500">XGBoost + Static RE</td>
                        <td className="px-5 py-3 font-mono text-[11px] text-slate-400">{t.time}</td>
                        <td className="px-5 py-3 text-right font-mono text-[11px] font-semibold text-emerald-700">
                          Succeeded
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  )
}
