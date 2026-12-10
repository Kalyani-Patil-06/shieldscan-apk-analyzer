import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import axios from 'axios'
import ThreatSearchPanel from './ThreatSearchPanel'

export default function UploadZone({ onAnalysisComplete, onOpenReport, isLoading, setIsLoading }) {
  const [error, setError] = useState(null)
  const [statusText, setStatusText] = useState('')
  const [activeStage, setActiveStage] = useState(0) // 0 idle, 1 intake, 2 detection, 3 evidence
  const [progress, setProgress] = useState(0)
  const [selectedFileName, setSelectedFileName] = useState('')
  const [activeMode, setActiveMode] = useState('upload')

  const pollForResult = async (fileId) => {
    const maxAttempts = 60
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(r => setTimeout(r, 1500))
      try {
        const res = await axios.get(`/status/${fileId}`)
        const currentStatus = res.data.status

        if (currentStatus === 'ANALYZING_STATIC') {
          setActiveStage(1)
          setProgress(42)
          setStatusText('Decompiling Dalvik bytecode, manifest & C2 signatures...')
        } else if (currentStatus === 'RUNNING_ML_CLASSIFIER') {
          setActiveStage(2)
          setProgress(74)
          setStatusText('Scoring signals with XGBoost & SHAP TreeExplainer...')
        } else if (currentStatus === 'GENERATING_REPORT') {
          setActiveStage(3)
          setProgress(90)
          setStatusText('Synthesizing forensic report & STIX 2.1 bundle...')
        } else if (currentStatus === 'COMPLETED') {
          setActiveStage(3)
          setProgress(100)
          setStatusText('Analysis complete.')
          const reportRes = await axios.get(`/report/${fileId}`)
          return reportRes.data
        } else if (currentStatus === 'FAILED') {
          throw new Error('Analysis failed on server: ' + (res.data.error || 'Check server logs'))
        }
      } catch (e) {
        if (e.message && e.message.includes('Analysis failed')) {
          throw e
        }
      }
    }
    throw new Error('Analysis timed out. Please check backend terminal.')
  }

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0]
    if (!file || !file.name.endsWith('.apk')) {
      setError('Please upload a valid .apk file.')
      return
    }
    setError(null)
    setIsLoading(true)
    setSelectedFileName(file.name)
    setActiveStage(1)
    setProgress(24)
    setStatusText('Validating package metadata and uploading...')

    try {
      const formData = new FormData()
      formData.append('file', file)
      const uploadRes = await axios.post('/upload_apk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      const fileId = uploadRes.data.file_id
      setProgress(35)
      setStatusText('Package queued. Starting static reverse engineering...')
      const result = await pollForResult(fileId)
      onAnalysisComplete(result)
    } catch (err) {
      setError(err.message || 'Upload failed. Is the backend running?')
      setActiveStage(0)
      setProgress(0)
    } finally {
      setIsLoading(false)
      setStatusText('')
    }
  }, [onAnalysisComplete, setIsLoading])

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: { 'application/vnd.android.package-archive': ['.apk'] },
    maxFiles: 1,
    disabled: isLoading
  })

  const stages = [
    { id: 1, code: '01 / Intake', desc: 'Validate package metadata and signature.' },
    { id: 2, code: '02 / Detection', desc: 'Score signals against the fraud model.' },
    { id: 3, code: '03 / Evidence', desc: 'Review the report and export findings.' },
  ]

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Editorial Header */}
      <div className="border-b border-slate-200 pb-4">
        <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
          Investigate / Intake
        </p>
        <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Analyze APK</h2>
        <p className="text-xs text-slate-500 mt-1">
          Submit an Android package for a malware and banking fraud assessment.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex bg-slate-100 p-1 rounded-md border border-slate-200">
        <button
          type="button"
          onClick={() => { setActiveMode('upload'); setError(null) }}
          className={`px-3.5 py-1.5 rounded text-xs font-medium transition cursor-pointer ${
            activeMode === 'upload'
              ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          APK Upload
        </button>
        <button
          type="button"
          onClick={() => { setActiveMode('search'); setError(null) }}
          className={`px-3.5 py-1.5 rounded text-xs font-medium transition cursor-pointer ${
            activeMode === 'search'
              ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Online Threat Search
        </button>
      </div>

      {/* Upload Mode: 2-Column Layout */}
      {activeMode === 'upload' && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 Cols: Dropzone */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-slate-900">Upload APK File</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Add an Android package to begin a scan.</p>
            </div>

            <div
              {...getRootProps()}
              className={`
                border border-dashed rounded-md p-10 text-center cursor-pointer transition
                ${isDragActive ? 'border-[#2C4A8C] bg-blue-50/30' : 'border-slate-300 bg-[#FAFAFB] hover:border-[#2C4A8C]/60'}
                ${isLoading ? 'opacity-70 cursor-not-allowed' : ''}
              `}
            >
              <input {...getInputProps()} />
              {isLoading ? (
                <div className="flex flex-col items-center gap-3 py-2">
                  <Loader2 className="w-6 h-6 text-[#2C4A8C] animate-spin" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{statusText}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-mono">{selectedFileName}</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2.5">
                  <div className="w-9 h-9 rounded-md border border-slate-200 bg-white flex items-center justify-center text-[#2C4A8C]">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-800">
                      {isDragActive ? 'Drop your .apk file here...' : 'Drag and drop an .apk file here'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Accepted file type: .apk</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); open() }}
                    className="mt-1 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:border-[#2C4A8C] text-[11px] font-medium text-slate-700 hover:text-[#2C4A8C] transition cursor-pointer"
                  >
                    Browse files
                  </button>
                </div>
              )}
            </div>

            {/* File Progress Strip */}
            {(isLoading || selectedFileName) && !error && (
              <div className="border border-slate-200 rounded-md p-3 bg-[#FAFAFB]">
                <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                  <span className="text-slate-700 truncate">{selectedFileName}</span>
                  <span className="text-[#2C4A8C] font-semibold">{progress}% analyzed</span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#2C4A8C] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-md text-xs">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Right 4 Cols: Analysis Stages */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="text-xs font-semibold text-slate-900 mb-3">Analysis stages</h3>
            <div className="space-y-3">
              {stages.map((st) => {
                const done = activeStage > st.id
                const current = activeStage === st.id
                return (
                  <div
                    key={st.id}
                    className={`p-3 rounded-md border transition ${
                      current
                        ? 'border-[#2C4A8C] bg-blue-50/40'
                        : done
                        ? 'border-emerald-200 bg-emerald-50/30'
                        : 'border-slate-200 bg-[#FAFAFB]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-mono font-semibold ${
                        current ? 'text-[#2C4A8C]' : done ? 'text-emerald-700' : 'text-slate-700'
                      }`}>
                        {st.code}
                      </span>
                      {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{st.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Search Mode */}
      {activeMode === 'search' && (
        <ThreatSearchPanel onOpenReport={onOpenReport} />
      )}
    </div>
  )
}
