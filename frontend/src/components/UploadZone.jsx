import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, Loader2, AlertCircle, Globe, FileUp } from 'lucide-react'
import axios from 'axios'
import ThreatSearchPanel from './ThreatSearchPanel'

export default function UploadZone({ onAnalysisComplete, onOpenReport, isLoading, setIsLoading }) {
  const [error, setError] = useState(null)
  const [statusText, setStatusText] = useState('')
  const [activeMode, setActiveMode] = useState('upload')

  const pollForResult = async (fileId) => {
    const maxAttempts = 60
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(r => setTimeout(r, 2000))
      try {
        const res = await axios.get(`/status/${fileId}`)
        const currentStatus = res.data.status

        if (currentStatus === 'ANALYZING_STATIC') {
          setStatusText('Decompiling Dalvik bytecode, ARA checks & certificates...')
        } else if (currentStatus === 'RUNNING_ML_CLASSIFIER') {
          setStatusText('Executing XGBoost inference & SHAP localization...')
        } else if (currentStatus === 'GENERATING_REPORT') {
          setStatusText('Synthesizing GenAI multi-view threat narrative...')
        } else if (currentStatus === 'COMPLETED') {
          setStatusText('Finalizing report and persisting in SQLite...')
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
    setStatusText('Uploading APK to Secure Ingestion Portal...')

    try {
      const formData = new FormData()
      formData.append('file', file)
      const uploadRes = await axios.post('/upload_apk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      const fileId = uploadRes.data.file_id
      setStatusText('APK uploaded. Running real-time ML analysis pipeline...')
      const result = await pollForResult(fileId)
      onAnalysisComplete(result)
    } catch (err) {
      setError(err.message || 'Upload failed. Is the backend running?')
    } finally {
      setIsLoading(false)
      setStatusText('')
    }
  }, [onAnalysisComplete, setIsLoading])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/vnd.android.package-archive': ['.apk'] },
    maxFiles: 1,
    disabled: isLoading
  })

  return (
    <div className="max-w-5xl mx-auto">
      {/* Page Title */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">APK Threat Analysis Console</h2>
        <p className="text-xs text-slate-500 mt-0.5">Upload a suspicious Android package or search global feeds</p>
      </div>

      {/* Mode Toggle */}
      <div className="flex gap-2 mb-6 bg-white p-1 rounded-xl border border-slate-200/80 w-fit shadow-2xs">
        <button
          onClick={() => { setActiveMode('upload'); setError(null) }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer
            ${activeMode === 'upload'
              ? 'bg-[#2C4A8C] text-white shadow-xs'
              : 'text-slate-500 hover:bg-slate-50'
            }`}
        >
          <FileUp className="w-3.5 h-3.5" />
          Upload APK File
        </button>
        <button
          onClick={() => { setActiveMode('search'); setError(null) }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer
            ${activeMode === 'search'
              ? 'bg-[#2C4A8C] text-white shadow-xs'
              : 'text-slate-500 hover:bg-slate-50'
            }`}
        >
          <Globe className="w-3.5 h-3.5" />
          Search Online Threats
        </button>
      </div>

      {/* Upload Mode */}
      {activeMode === 'upload' && (
        <div
          {...getRootProps()}
          className={`
            bg-white border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
            transition-all duration-200 shadow-2xs
            ${isDragActive ? 'border-[#2C4A8C] bg-blue-50/30' : 'border-slate-300/80 hover:border-[#2C4A8C]/50 hover:bg-blue-50/10'}
            ${isLoading ? 'opacity-60 cursor-not-allowed' : ''}
          `}
        >
          <input {...getInputProps()} />
          {isLoading ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 text-[#2C4A8C] animate-spin" />
              <div>
                <p className="text-[#2C4A8C] font-semibold text-sm">{statusText}</p>
                <p className="text-xs text-slate-400 mt-1">Real-time XGBoost + Deep Static RE evaluation in progress...</p>
              </div>
              <div className="w-64 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                <div className="h-full bg-[#2C4A8C] rounded-full animate-pulse" style={{ width: '75%' }}></div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#2C4A8C]">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-slate-800 font-semibold text-base">
                  {isDragActive ? 'Drop your APK here...' : 'Drag & drop an APK file here'}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">or click to browse from local workstation</p>
              </div>
              <span className="text-[11px] text-slate-400 bg-slate-50 px-3 py-1 rounded-full border border-slate-200 mt-2">
                Supports .apk packages up to 100MB
              </span>
            </div>
          )}
        </div>
      )}

      {/* Search Mode */}
      {activeMode === 'search' && (
        <ThreatSearchPanel onOpenReport={onOpenReport} />
      )}

      {/* Error display */}
      {error && (
        <div className="mt-4 flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 px-4 py-2.5 rounded-lg text-xs">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
