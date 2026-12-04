import { useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import ReactMarkdown from 'react-markdown'
import axios from 'axios'
import {
  ArrowLeft, FileText, Hash, Lock, Activity,
  AlertTriangle, Download, Copy, Check, Cpu, ShieldAlert, Globe, FileKey
} from 'lucide-react'

function RiskGauge({ score }) {
  const isCritical = score >= 80
  const isHigh = score >= 60
  const isMedium = score >= 40
  
  const color = isCritical ? '#dc2626' : isHigh ? '#ea580c' : isMedium ? '#ca8a04' : '#16a34a'
  const bgColor = isCritical ? 'bg-red-50/70 border-red-200' : isHigh ? 'bg-orange-50/70 border-orange-200' : isMedium ? 'bg-yellow-50/70 border-yellow-200' : 'bg-emerald-50/70 border-emerald-200'
  const label = isCritical ? 'CRITICAL' : isHigh ? 'HIGH' : isMedium ? 'MEDIUM' : 'LOW'
  
  const data = [
    { name: 'score', value: score },
    { name: 'remaining', value: 100 - score }
  ]

  return (
    <div className={`flex flex-col items-center justify-center p-3.5 rounded-xl border ${bgColor} h-full min-w-[140px]`}>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Composite Risk</p>
      <div className="w-28 h-16 relative flex items-center justify-center">
        <ResponsiveContainer width="100%" height={90}>
          <PieChart>
            <Pie
              data={data} cx="50%" cy="100%"
              startAngle={180} endAngle={0}
              innerRadius={36} outerRadius={48}
              paddingAngle={0} dataKey="value"
            >
              <Cell fill={color} />
              <Cell fill="#e2e8f0" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-0.5">
          <span className="text-2xl font-black tracking-tight" style={{ color }}>{score}</span>
        </div>
      </div>
      <span className="text-[10px] font-extrabold tracking-widest mt-1 px-2 py-0.5 rounded-full bg-white/80 border border-slate-200/60" style={{ color }}>
        {label}
      </span>
    </div>
  )
}

function InfoCard({ icon: Icon, title, value, accent = false }) {
  return (
    <div className={`rounded-xl border p-3 flex flex-col justify-between ${accent ? 'bg-red-50/70 border-red-200' : 'bg-white border-slate-200/80'}`}>
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className={`w-3.5 h-3.5 ${accent ? 'text-red-600' : 'text-slate-400'}`} />
        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">{title}</span>
      </div>
      <p className={`text-xl font-black ${accent ? 'text-red-600' : 'text-slate-800'}`}>{value}</p>
    </div>
  )
}

function PermissionBadge({ perm, isCritical }) {
  const shortName = perm.split('.').pop()
  return (
    <span className={`
      inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium
      ${isCritical
        ? 'bg-red-50 text-red-700 border border-red-200 font-semibold'
        : 'bg-slate-50 text-slate-600 border border-slate-200'
      }
    `}>
      {isCritical && <AlertTriangle className="w-3 h-3 text-red-500 flex-shrink-0" />}
      {shortName}
    </span>
  )
}

export default function ReportView({ data, onReset }) {
  const [activeTab, setActiveTab] = useState('report')
  const [copiedHash, setCopiedHash] = useState(null)

  const staticData = data.static_data || {}
  const riskScore = data.risk_score || 0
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
  const bankKeywords = staticData.banking_keywords || []
  const obfuscation = staticData.obfuscation || {}
  const certificate = staticData.certificate || {}

  const handleCopy = (hashKey, hashValue) => {
    navigator.clipboard.writeText(hashValue)
    setCopiedHash(hashKey)
    setTimeout(() => setCopiedHash(null), 2000)
  }

  const handleExportStix = async () => {
    let payload = staticData
    if (data.file_id) {
      try {
        const res = await axios.get(`/export_stix/${data.file_id}`)
        if (res.data) payload = res.data
      } catch {
        // Fallback to staticData if endpoint unavailable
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

  const tabs = [
    { id: 'report', label: 'GenAI Threat Intelligence', icon: FileText },
    { id: 'shap', label: 'Explainable AI (SHAP & Rules)', icon: Cpu },
    { id: 'static', label: 'Deep Reverse Engineering', icon: Activity },
    { id: 'hashes', label: 'Cryptographic IOCs', icon: Hash },
  ]

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Back Button */}
      <button
        onClick={onReset}
        className="flex items-center gap-1.5 text-slate-500 hover:text-[#2C4A8C] transition group cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span className="text-xs font-semibold">Back to Analysis Console</span>
      </button>

      {/* ═══ TOP SUMMARY CARD ═══ */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                Analyzed Payload
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-[#2C4A8C] border border-blue-100">
                XGBoost + Deep Static RE Verified
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              {staticData.app_name || 'Analyzed Package'}
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              {staticData.package_name || 'com.example.package'}
            </p>
          </div>

          <button 
            onClick={handleExportStix}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2C4A8C] hover:bg-[#233b70] rounded-xl transition shadow-xs cursor-pointer self-start sm:self-center"
          >
            <Download className="w-3.5 h-3.5" />
            Export STIX 2.1 Bundle
          </button>
        </div>

        {/* 5-Column Stats & Risk Gauge */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5 items-stretch">
          <InfoCard icon={Lock} title="Permissions" value={staticData.permissions_count || 0} />
          <InfoCard
            icon={AlertTriangle}
            title="Critical Threats"
            value={criticalPerms.length}
            accent={criticalPerms.length > 0}
          />
          <InfoCard icon={Activity} title="Receivers" value={staticData.receivers_count || 0} />
          <InfoCard icon={Activity} title="Services" value={staticData.services_count || 0} />
          <div className="col-span-2 md:col-span-1">
            <RiskGauge score={riskScore} />
          </div>
        </div>
      </div>

      {/* ═══ TABS NAVIGATION ═══ */}
      <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-slate-200/80 w-fit shadow-2xs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer
              ${activeTab === tab.id
                ? 'bg-[#2C4A8C] text-white shadow-xs'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }
            `}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ═══ TAB CONTENT PANELS ═══ */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
        
        {/* TAB 1: GenAI Threat Intelligence */}
        {activeTab === 'report' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Multi-View GenAI Threat Synthesis</h3>
                <p className="text-xs text-slate-400 mt-0.5">Synthesized using banking-specific TTP heuristics &amp; LLM prompts</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-50 px-2.5 py-1 rounded border border-slate-200">
                Gemini Multi-View Mode
              </span>
            </div>

            <div className="prose prose-slate max-w-none text-xs leading-relaxed space-y-4 pt-1">
              <ReactMarkdown
                components={{
                  h3: ({ node, ...props }) => (
                    <div className="mt-6 mb-2 border-b border-slate-100 pb-1.5">
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2" {...props} />
                    </div>
                  ),
                  p: ({ node, ...props }) => <p className="text-slate-700 leading-relaxed my-2" {...props} />,
                  ul: ({ node, ...props }) => <ul className="list-disc pl-5 space-y-1.5 text-slate-700 my-2" {...props} />,
                  li: ({ node, ...props }) => <li className="text-slate-700 leading-normal" {...props} />,
                  strong: ({ node, ...props }) => <strong className="font-bold text-slate-900" {...props} />,
                  code: ({ node, ...props }) => (
                    <code className="bg-slate-100 text-[#2C4A8C] px-1.5 py-0.5 rounded text-[11px] font-mono border border-slate-200" {...props} />
                  )
                }}
              >
                {reportMarkdown}
              </ReactMarkdown>
            </div>
          </div>
        )}

        {/* TAB 2: Explainable AI (SHAP & Banking Rule Engine) */}
        {activeTab === 'shap' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-sm font-bold text-slate-900">SHAP Feature Attribution (Why did the model classify this?)</h3>
                <span className="text-[10px] font-semibold bg-blue-50 text-[#2C4A8C] px-2 py-0.5 rounded border border-blue-100">
                  TreeExplainer Localized
                </span>
              </div>
              <p className="text-xs text-slate-500">
                XGBoost calculates feature contributions (+SHAP value) showing which exact permissions triggered the risk score.
              </p>
            </div>

            {topDrivers.length > 0 ? (
              <div className="space-y-3">
                {topDrivers.map((driver, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-mono font-bold text-slate-900">{driver.feature}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Identified as high-confidence banking attack vector</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-1 rounded">
                        +{driver.shap_value} SHAP Weight
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-xl border border-slate-200 bg-slate-50 text-center">
                <Check className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">No Malicious Permission Patterns Detected</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  The model did not observe dangerous banking trojan features in this application.
                </p>
              </div>
            )}

            {triggeredRules.length > 0 && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Banking Fraud Rule Engine Detections ({triggeredRules.length})
                </h4>
                <div className="grid md:grid-cols-2 gap-3">
                  {triggeredRules.map((rule, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-mono font-bold text-slate-900">{rule.rule}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          rule.severity === 'CRITICAL' ? 'bg-red-100 text-red-700'
                          : rule.severity === 'HIGH' ? 'bg-orange-100 text-orange-700'
                          : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {rule.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">{rule.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Deep Static Reverse Engineering */}
        {activeTab === 'static' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-3">Extracted Application Permissions ({allPerms.length})</h3>
              <div className="flex flex-wrap gap-1.5">
                {allPerms.map(perm => (
                  <PermissionBadge key={perm} perm={perm} isCritical={criticalPerms.includes(perm)} />
                ))}
                {allPerms.length === 0 && (
                  <p className="text-xs text-slate-400">No permissions declared in AndroidManifest.xml</p>
                )}
              </div>
            </div>

            {staticData.risky_apis && staticData.risky_apis.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 mb-3">Sensitive Dalvik API Invocations</h3>
                <div className="flex flex-wrap gap-2">
                  {staticData.risky_apis.map(api => (
                    <span key={api} className="px-2.5 py-1 rounded-md text-xs font-mono bg-orange-50 text-orange-700 border border-orange-200">
                      {api}()
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Anti-Runtime Analysis (ARA) & Network C2 */}
            <div className="grid md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
              <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70">
                <div className="flex items-center gap-2 mb-2">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Anti-Runtime Analysis (ARA)</h4>
                </div>
                {araDetections.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-red-700 font-medium">
                    {araDetections.map((item, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">No emulator, debugger, or root-evasion checks detected.</p>
                )}
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70">
                <div className="flex items-center gap-2 mb-2">
                  <Globe className="w-4 h-4 text-[#2C4A8C]" />
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Extracted C2 Endpoints &amp; Keywords</h4>
                </div>
                {(c2Urls.length > 0 || c2Ips.length > 0) ? (
                  <div className="space-y-1.5 text-xs font-mono">
                    {c2Urls.map((u, i) => (
                      <p key={i} className="text-red-700 break-all bg-red-50 px-2 py-0.5 rounded border border-red-100">{u}</p>
                    ))}
                    {c2Ips.map((ip, i) => (
                      <p key={i} className="text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-100 w-fit">IP: {ip}</p>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No hardcoded C2 URLs or IPv4 addresses extracted.</p>
                )}
                {bankKeywords.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {bankKeywords.map(kw => (
                      <span key={kw} className="px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-[#2C4A8C] rounded border border-blue-100">
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Obfuscation & Certificate Analysis */}
            <div className="grid md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl border border-slate-200/80 bg-white">
                <div className="flex items-center gap-2 mb-2">
                  <Cpu className="w-4 h-4 text-[#2C4A8C]" />
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Code Obfuscation &amp; Entropy</h4>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 p-2 rounded border border-slate-100">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">DEX Shannon Entropy</span>
                    <span className="font-mono font-bold text-slate-800">{obfuscation.dex_entropy ?? 0} / 8.0</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded border border-slate-100">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Short Class Ratio</span>
                    <span className="font-mono font-bold text-slate-800">{Math.round((obfuscation.short_class_ratio ?? 0) * 100)}%</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 bg-white">
                <div className="flex items-center gap-2 mb-2">
                  <FileKey className="w-4 h-4 text-[#2C4A8C]" />
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Signing Certificate Analysis</h4>
                </div>
                <div className="text-xs space-y-1">
                  <p>
                    <span className="text-slate-400 font-semibold">Status: </span>
                    <span className={`font-mono font-bold ${certificate.signed ? 'text-slate-800' : 'text-red-600'}`}>
                      {certificate.status || 'UNKNOWN'}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600 break-all">
                    <span className="text-slate-400 font-semibold">Issuer: </span>
                    {certificate.issuer || 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Cryptographic Hashes */}
        {activeTab === 'hashes' && (
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-1">Cryptographic Fingerprints (IOCs)</h3>
            <p className="text-xs text-slate-400 mb-4">
              Export these indicators directly into SIEM watchlists or firewall blocklists.
            </p>
            <div className="space-y-2.5">
              {Object.entries(hashes).map(([algo, value]) => (
                <div key={algo} className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{algo}</span>
                    <p className="text-xs font-mono text-slate-800 mt-0.5 break-all">{value}</p>
                  </div>
                  <button
                    onClick={() => handleCopy(algo, value)}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-[#2C4A8C] transition cursor-pointer ml-3 flex-shrink-0"
                    title="Copy Hash"
                  >
                    {copiedHash === algo ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
