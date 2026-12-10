import { useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import ReactMarkdown from 'react-markdown'
import {
  ArrowLeft, ArrowUpRight, Copy, Check, AlertTriangle, ShieldCheck
} from 'lucide-react'

function RiskGauge({ score }) {
  const isCritical = score >= 80
  const isHigh = score >= 60
  const isMedium = score >= 40

  const color = isCritical ? '#DC2626' : isHigh ? '#EA580C' : isMedium ? '#CA8A04' : '#16A34A'
  const label = isCritical ? 'HIGH RISK' : isHigh ? 'ELEVATED' : isMedium ? 'MODERATE' : 'LOW RISK'

  const data = [
    { name: 'score', value: score },
    { name: 'remaining', value: Math.max(0, 100 - score) },
  ]

  return (
    <div className="flex flex-col items-center">
      <div className="w-32 h-16 relative flex items-center justify-center">
        <ResponsiveContainer width="100%" height={80}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="100%"
              startAngle={180}
              endAngle={0}
              innerRadius={36}
              outerRadius={46}
              paddingAngle={0}
              dataKey="value"
            >
              <Cell fill={color} />
              <Cell fill="#E2E8F0" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-0.5">
          <span className="font-serif text-3xl text-slate-900 leading-none">{score}</span>
        </div>
      </div>
      <div className="flex items-center justify-between w-32 text-[9px] font-mono text-slate-400 px-2 mt-0.5">
        <span>0</span>
        <span className="font-semibold tracking-wider" style={{ color }}>{label}</span>
        <span>100</span>
      </div>
    </div>
  )
}

export default function ReportView({ data, onReset }) {
  const [activeTab, setActiveTab] = useState('report')
  const [copiedHash, setCopiedHash] = useState(null)

  const staticData = data.static_data || {}
  const riskScore = data.risk_score ?? 0
  const reportMarkdown = data.report || 'No report generated.'
  const criticalPerms = staticData.critical_permissions || []
  const allPerms = staticData.permissions || []
  const hashes = staticData.hashes || {}
  const mlDetails = data.ml_details || {}
  const topDrivers = mlDetails.top_drivers || []
  const triggeredRules = mlDetails.triggered_rules || []
  const araDetections = staticData.ara_detections || []
  const c2Urls = staticData.c2_urls || []
  const c2Ips = staticData.c2_ips || []
  const bankingKeywords = staticData.banking_keywords || []
  const obfuscation = staticData.obfuscation || {}
  const certificate = staticData.certificate || {}

  const appInitial = (staticData.app_name || 'A').charAt(0).toUpperCase()
  const reportCode = (data.file_id || 'SAMPLE').slice(0, 10).toUpperCase()

  const handleCopy = (hashKey, hashValue) => {
    navigator.clipboard.writeText(hashValue)
    setCopiedHash(hashKey)
    setTimeout(() => setCopiedHash(null), 2000)
  }

  const handleExportStix = async () => {
    let payload = staticData
    if (data.file_id) {
      try {
        const res = await fetch(`/export_stix/${data.file_id}`)
        if (res.ok) payload = await res.json()
      } catch {
        // fallback to staticData
      }
    }
    const element = document.createElement('a')
    const file = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    element.href = URL.createObjectURL(file)
    element.download = `${staticData.package_name || 'sample'}_STIX2.1.json`
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  // Dynamic evidence highlights for the GenAI Report tab
  const evidenceHighlights = [
    certificate.status
      ? `Signing certificate status: ${certificate.status} (${certificate.issuer || 'N/A'}).`
      : 'Signing certificate analyzed against bank registry metadata.',
    criticalPerms.length > 0
      ? `The manifest declares ${criticalPerms.length} sensitive banking capability/capabilities (${criticalPerms.map(p => p.split('.').pop()).slice(0, 3).join(', ')}).`
      : `The manifest declares ${allPerms.length} standard Android permission(s) without critical banking hooks.`,
    (c2Urls.length > 0 || c2Ips.length > 0)
      ? `Extracted ${(c2Urls.length + c2Ips.length)} external endpoint indicator(s) (${[...c2Urls, ...c2Ips].slice(0, 2).join(', ')}).`
      : 'No hardcoded external command-and-control URLs extracted from bytecode.',
  ]

  const tabs = [
    { id: 'report', label: 'GenAI Report' },
    { id: 'shap', label: 'Explainable AI' },
    { id: 'static', label: 'Static RE' },
    { id: 'hashes', label: 'Cryptographic IOCs' },
  ]

  const maxShap = Math.max(0.5, ...topDrivers.map(d => Math.abs(d.shap_value || 0)))

  return (
    <div className="max-w-5xl mx-auto space-y-5">

      {/* Back Link */}
      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-[#2C4A8C] transition cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Console</span>
      </button>

      {/* ═══ TOP FORENSIC SUMMARY HEADER CARD ═══ */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Left Identity */}
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-md border border-slate-200 bg-[#FAFAFB] flex items-center justify-center font-serif text-xl text-slate-900 flex-shrink-0">
              {appInitial}
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                Forensic Report / {reportCode}
              </p>
              <h2 className="text-xl font-semibold text-slate-900 tracking-tight mt-0.5">
                {staticData.app_name || 'Analyzed Application'}
              </h2>
              <p className="text-xs font-mono text-slate-500 mt-0.5">
                {staticData.package_name || 'com.example.unknown'}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${
                  riskScore >= 80
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : riskScore >= 60
                    ? 'bg-orange-50 text-orange-700 border-orange-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}>
                  {riskScore >= 80 ? 'Suspected banking trojan' : riskScore >= 60 ? 'Suspicious APK' : 'Clean / Benign profile'}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  Permissions: {staticData.permissions_count || 0} · Critical: {criticalPerms.length}
                </span>
              </div>
            </div>
          </div>

          {/* Right Risk Gauge & STIX Export */}
          <div className="flex items-center gap-5 self-start md:self-center">
            <RiskGauge score={riskScore} />
            <button
              type="button"
              onClick={handleExportStix}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-200 bg-white hover:border-[#2C4A8C] text-xs font-medium text-slate-800 hover:text-[#2C4A8C] transition cursor-pointer"
            >
              <span>Export STIX 2.1</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ═══ TABS NAVIGATION ═══ */}
      <div className="border-b border-slate-200 flex items-center gap-6 px-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`pb-2.5 text-xs font-medium transition relative cursor-pointer ${
              activeTab === tab.id
                ? 'text-[#2C4A8C] font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
            {activeTab === tab.id && (
              <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#2C4A8C]" />
            )}
          </button>
        ))}
      </div>

      {/* ═══ TAB 1: GENAI REPORT ═══ */}
      {activeTab === 'report' && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 cols: Narrative + Evidence Highlights */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">GenAI Report</h3>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                riskScore >= 60 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                {riskScore >= 60 ? 'Analyst review required' : 'Standard clearance'}
              </span>
            </div>

            <div className="prose prose-slate max-w-none text-xs leading-relaxed">
              <ReactMarkdown
                components={{
                  h3: ({ node, ...props }) => (
                    <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mt-5 mb-2 pb-1 border-b border-slate-100" {...props} />
                  ),
                  p: ({ node, ...props }) => <p className="text-slate-600 leading-relaxed my-2" {...props} />,
                  ul: ({ node, ...props }) => <ul className="list-disc pl-4 space-y-1 text-slate-600 my-2" {...props} />,
                  li: ({ node, ...props }) => <li className="text-slate-600" {...props} />,
                  strong: ({ node, ...props }) => <strong className="font-semibold text-slate-900" {...props} />,
                  code: ({ node, ...props }) => (
                    <code className="bg-slate-100 text-[#2C4A8C] px-1.5 py-0.5 rounded text-[11px] font-mono border border-slate-200" {...props} />
                  ),
                }}
              >
                {reportMarkdown}
              </ReactMarkdown>
            </div>

            {/* Numbered Evidence Highlights */}
            <div className="pt-4 border-t border-slate-100">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-3">
                Evidence Highlights
              </p>
              <div className="space-y-2.5">
                {evidenceHighlights.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 rounded-md bg-[#FAFAFB] border border-slate-200/80 text-xs">
                    <span className="text-[10px] font-mono font-semibold text-[#2C4A8C] pt-0.5">
                      0{idx + 1}
                    </span>
                    <span className="text-slate-700 leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 4 cols: Triage Recommendation & Model Note */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                Triage recommendation
              </p>
              <p className="text-sm font-semibold text-slate-900">
                {riskScore >= 80 ? 'Priority review & block' : riskScore >= 60 ? 'Priority review' : 'Archive as benign'}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                {riskScore >= 60
                  ? 'Quarantine the sample, export STIX 2.1 indicators to SIEM, and verify provenance against the bank registry before escalation.'
                  : 'No immediate banking threat vectors observed. Log cryptographic hash for historical tracking.'}
              </p>
            </div>

            <div className="bg-[#FAFAFB] border border-slate-200 rounded-lg p-5">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1.5">
                Model output
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Risk scores are XGBoost probability estimates paired with SHAP feature attribution and static reverse engineering evidence.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ═══ TAB 2: EXPLAINABLE AI (SHAP + FRAUD RULES) ═══ */}
      {activeTab === 'shap' && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 cols: Local SHAP Attribution */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-slate-900">Local SHAP attribution</h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-5">
              Top contributions to the sample&apos;s risk score (XGBoost TreeExplainer).
            </p>

            {topDrivers.length > 0 ? (
              <div className="space-y-4">
                {topDrivers.map((driver, idx) => {
                  const pct = Math.min(100, Math.round((Math.abs(driver.shap_value || 0) / maxShap) * 100))
                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-slate-800 font-medium">{driver.feature}</span>
                        <span className="font-mono font-semibold text-[#2C4A8C]">+{driver.shap_value}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#2C4A8C] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="p-6 rounded-md border border-slate-200 bg-[#FAFAFB] text-center">
                <ShieldCheck className="w-6 h-6 text-emerald-600 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-800">No malicious SHAP drivers flagged</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  This package did not trigger high-risk banking trojan permissions.
                </p>
              </div>
            )}
          </div>

          {/* Right 5 cols: Fraud Rules */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Fraud Rules</h3>
            {triggeredRules.length > 0 ? (
              <div className="space-y-2.5">
                {triggeredRules.map((r, idx) => (
                  <div key={idx} className="p-3 rounded-md border border-slate-200 bg-[#FAFAFB]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-900">{r.rule}</span>
                      <span className={`text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border ${
                        r.severity === 'CRITICAL' ? 'bg-red-50 text-red-700 border-red-200' :
                        r.severity === 'HIGH' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                        'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {r.severity}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{r.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No banking fraud rules triggered for this package.</p>
            )}
          </div>
        </div>
      )}

      {/* ═══ TAB 3: STATIC RE ═══ */}
      {activeTab === 'static' && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Static RE</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inventory of observed package artifacts, extracted endpoints, evasion probes, and signing identity.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {/* PERMISSIONS */}
            <div className="p-4 rounded-md border border-slate-200 bg-[#FAFAFB]">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2.5">
                Permissions ({allPerms.length})
              </p>
              {allPerms.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {allPerms.map((perm) => {
                    const isCrit = criticalPerms.includes(perm)
                    return (
                      <span
                        key={perm}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono border ${
                          isCrit
                            ? 'bg-red-50 text-red-700 border-red-200 font-medium'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {isCrit && <AlertTriangle className="w-3 h-3 text-red-500" />}
                        {perm.split('.').pop()}
                      </span>
                    )
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No permissions declared.</p>
              )}
            </div>

            {/* C2 URLS / IPS */}
            <div className="p-4 rounded-md border border-slate-200 bg-[#FAFAFB]">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2.5">
                C2 URLs / IPs
              </p>
              {(c2Urls.length > 0 || c2Ips.length > 0) ? (
                <div className="flex flex-wrap gap-1.5">
                  {c2Urls.map((u, i) => (
                    <span key={`u-${i}`} className="px-2 py-0.5 rounded text-[11px] font-mono bg-red-50 text-red-700 border border-red-200 break-all">
                      {u}
                    </span>
                  ))}
                  {c2Ips.map((ip, i) => (
                    <span key={`ip-${i}`} className="px-2 py-0.5 rounded text-[11px] font-mono bg-orange-50 text-orange-700 border border-orange-200">
                      {ip}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No external C2 URLs or IP literals observed.</p>
              )}
            </div>

            {/* APIS */}
            <div className="p-4 rounded-md border border-slate-200 bg-[#FAFAFB]">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2.5">
                APIs
              </p>
              {staticData.risky_apis?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {staticData.risky_apis.map((api) => (
                    <span key={api} className="px-2 py-0.5 rounded text-[11px] font-mono bg-white text-slate-800 border border-slate-200">
                      {api}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No sensitive Dalvik API invocations flagged.</p>
              )}
            </div>

            {/* ENTROPY */}
            <div className="p-4 rounded-md border border-slate-200 bg-[#FAFAFB]">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2.5">
                Entropy
              </p>
              <p className="text-xs font-mono text-slate-800">
                classes.dex: <span className="font-semibold">{obfuscation.dex_entropy ?? 0.0} bits/byte</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Short class ratio: {obfuscation.short_class_ratio ?? 0.0} · Obfuscation:{' '}
                <span className={obfuscation.is_obfuscated ? 'text-orange-600 font-medium' : 'text-emerald-600 font-medium'}>
                  {obfuscation.is_obfuscated ? 'Detected' : 'Normal'}
                </span>
              </p>
            </div>

            {/* ARA EVASION */}
            <div className="p-4 rounded-md border border-slate-200 bg-[#FAFAFB]">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2.5">
                ARA Evasion
              </p>
              {araDetections.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {araDetections.map((ara, i) => (
                    <span key={i} className="px-2 py-0.5 rounded text-[11px] font-mono bg-red-50 text-red-700 border border-red-200">
                      {ara}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Not confirmed from static evidence.</p>
              )}
            </div>

            {/* CERT & BRAND KEYWORDS */}
            <div className="p-4 rounded-md border border-slate-200 bg-[#FAFAFB]">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2.5">
                Cert
              </p>
              <p className="text-xs font-mono text-slate-800">
                Status: <span className="font-semibold">{certificate.status || 'UNKNOWN'}</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                Issuer: {certificate.issuer || 'N/A'}
              </p>
              {bankingKeywords.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {bankingKeywords.map((kw) => (
                    <span key={kw} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-[#2C4A8C] border border-blue-200">
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══ TAB 4: CRYPTOGRAPHIC IOCS ═══ */}
      {activeTab === 'hashes' && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Cryptographic IOCs</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Fingerprints for APK identification, SIEM watchlists, and firewall correlation.
            </p>
          </div>

          <div className="space-y-3">
            {Object.entries(hashes).map(([algo, value]) => (
              <div key={algo} className="p-3.5 rounded-md border border-slate-200 bg-[#FAFAFB] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                    APK {algo.toUpperCase()}
                  </p>
                  <p className="text-xs font-mono text-slate-800 mt-1 break-all">{value}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(algo, value)}
                  className="p-1.5 rounded border border-slate-200 bg-white hover:border-[#2C4A8C] text-slate-500 hover:text-[#2C4A8C] transition cursor-pointer flex-shrink-0"
                  title="Copy hash"
                >
                  {copiedHash === algo ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}
