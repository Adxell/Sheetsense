import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileSpreadsheet, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../services/api'

export default function FileUpload({ onReportReady }) {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [selectedFile, setSelectedFile] = useState(null)

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length) {
      toast.error('Please upload an .xlsx, .xls, or .csv file')
      return
    }
    if (acceptedFiles.length) {
      setSelectedFile(acceptedFiles[0])
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv'],
    },
    maxFiles: 1,
    multiple: false,
  })

  async function handleProcess() {
    if (!selectedFile) return

    // Check AI settings
    const settings = JSON.parse(localStorage.getItem('sheetsense_ai_settings') || '{}')
    if (!settings.apiKey) {
      toast.error('Please configure your AI settings first (click the gear icon)')
      return
    }

    setUploading(true)
    setProgress(10)

    // Simulate progress steps
    const progressSteps = [
      { pct: 25, delay: 500 },
      { pct: 45, delay: 1500 },
      { pct: 65, delay: 3000 },
      { pct: 80, delay: 5000 },
    ]
    progressSteps.forEach(({ pct, delay }) => {
      setTimeout(() => setProgress(prev => Math.max(prev, pct)), delay)
    })

    try {
      const report = await api.processFile(selectedFile)
      setProgress(100)
      toast.success('Report generated successfully!')
      setTimeout(() => {
        onReportReady(report)
        setSelectedFile(null)
        setUploading(false)
        setProgress(0)
      }, 500)
    } catch (err) {
      toast.error(err.message)
      setUploading(false)
      setProgress(0)
    }
  }

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={`relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-300 ${
          isDragActive
            ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/20 scale-[1.01]'
            : selectedFile
            ? 'border-brand-300 dark:border-brand-700 bg-brand-50/30 dark:bg-brand-950/10'
            : 'border-slate-300 dark:border-slate-700 hover:border-brand-400 dark:hover:border-brand-600 hover:bg-slate-50 dark:hover:bg-surface-900'
        }`}
      >
        <input {...getInputProps()} />

        {selectedFile ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
              <FileSpreadsheet className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="font-medium text-sm">{selectedFile.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            </div>
            <button
              onClick={e => {
                e.stopPropagation()
                setSelectedFile(null)
              }}
              className="text-xs text-slate-500 hover:text-red-500 flex items-center gap-1 transition-colors"
            >
              <X className="w-3 h-3" /> Remove
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              <Upload className="w-7 h-7 text-slate-400" />
            </div>
            <div>
              <p className="font-medium text-sm">
                {isDragActive ? 'Drop your file here' : 'Drag & drop your Excel file'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports .xlsx, .xls, and .csv files
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Progress bar */}
      {uploading && (
        <div className="space-y-2 animate-fade-in">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Loader2 className="w-3 h-3 animate-spin" />
              {progress < 30
                ? 'Uploading...'
                : progress < 60
                ? 'AI analyzing schema...'
                : progress < 85
                ? 'Generating report code...'
                : 'Building Excel report...'}
            </span>
            <span className="font-mono text-slate-500">{progress}%</span>
          </div>
          <div className="h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brand-500 to-brand-400 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Process button */}
      {selectedFile && !uploading && (
        <button onClick={handleProcess} className="btn-primary w-full animate-slide-up">
          <FileSpreadsheet className="w-4 h-4" />
          Generate AI Report
        </button>
      )}
    </div>
  )
}
