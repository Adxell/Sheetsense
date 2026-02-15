import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import {
  Sun, Moon, Settings, LogOut, Zap, History,
  FileSpreadsheet, ChevronRight,
} from 'lucide-react'
import { useAuth, useTheme, useAISettings } from '../hooks'
import { api } from '../services/api'
import FileUpload from './FileUpload'
import ReportView from './ReportView'
import SettingsModal from './SettingsModal'

export default function Dashboard() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const { settings } = useAISettings()
  const [showSettings, setShowSettings] = useState(false)
  const [currentReport, setCurrentReport] = useState(null)
  const [reports, setReports] = useState([])
  const [loadingReports, setLoadingReports] = useState(true)

  useEffect(() => {
    api.listReports()
      .then(setReports)
      .catch(() => {})
      .finally(() => setLoadingReports(false))
  }, [currentReport])

  function handleReportReady(report) {
    setCurrentReport(report)
  }

  const hasApiKey = !!settings.apiKey

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      {/* Top nav */}
      <header className="sticky top-0 z-40 glass-card border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-display text-xl">Sheetsense</span>
          </div>

          <div className="flex items-center gap-1">
            {!hasApiKey && (
              <button
                onClick={() => setShowSettings(true)}
                className="hidden sm:flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 px-3 py-1.5 rounded-full font-medium mr-2 animate-pulse-soft"
              >
                <Settings className="w-3 h-3" />
                Configure AI Key
              </button>
            )}
            <button onClick={toggle} className="btn-ghost p-2 rounded-lg" title="Toggle theme">
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="btn-ghost p-2 rounded-lg"
              title="AI Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            <div className="hidden sm:block w-px h-6 bg-slate-200 dark:bg-slate-800 mx-1" />
            <span className="hidden sm:block text-sm text-slate-500 dark:text-slate-400 mr-1">
              {user?.name || user?.email}
            </span>
            <button onClick={logout} className="btn-ghost p-2 rounded-lg" title="Sign out">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentReport ? (
          <ReportView
            report={currentReport}
            onBack={() => setCurrentReport(null)}
          />
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Upload section */}
            <div className="lg:col-span-2 space-y-6">
              <div>
                <h1 className="text-2xl font-semibold">
                  Welcome{user?.name ? `, ${user.name}` : ''}
                </h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                  Upload an Excel file to generate an AI-enhanced report with native charts.
                </p>
              </div>

              <div className="card p-6">
                <h2 className="font-medium mb-4 flex items-center gap-2 text-sm">
                  <FileSpreadsheet className="w-4 h-4 text-brand-500" />
                  Upload & Analyze
                </h2>
                <FileUpload onReportReady={handleReportReady} />
              </div>

              {/* How it works */}
              <div className="card p-6">
                <h2 className="font-medium mb-4 text-sm">How it works</h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  {[
                    {
                      step: '01',
                      title: 'Upload',
                      desc: 'Drop your .xlsx, .xls, or .csv file',
                    },
                    {
                      step: '02',
                      title: 'AI Analysis',
                      desc: 'AI reads your data schema and generates report code',
                    },
                    {
                      step: '03',
                      title: 'Download',
                      desc: 'Get a professional Excel with native charts',
                    },
                  ].map(item => (
                    <div key={item.step} className="relative">
                      <span className="font-mono text-xs text-brand-500 font-semibold">
                        {item.step}
                      </span>
                      <h3 className="font-medium text-sm mt-1">{item.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Report history sidebar */}
            <div className="space-y-4">
              <h2 className="font-medium flex items-center gap-2 text-sm">
                <History className="w-4 h-4 text-slate-400" />
                Recent Reports
              </h2>

              {loadingReports ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="card p-4">
                      <div className="skeleton h-4 w-3/4 mb-2" />
                      <div className="skeleton h-3 w-1/2" />
                    </div>
                  ))}
                </div>
              ) : reports.length === 0 ? (
                <div className="card p-6 text-center">
                  <FileSpreadsheet className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                  <p className="text-sm text-slate-400">No reports yet</p>
                  <p className="text-xs text-slate-400 mt-0.5">Upload a file to get started</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {reports.map(report => (
                    <button
                      key={report.id}
                      onClick={async () => {
                        try {
                          const full = await api.getReport(report.id)
                          setCurrentReport({
                            report_id: full.id,
                            ...full,
                          })
                        } catch (err) {
                          toast.error(err.message)
                        }
                      }}
                      className="w-full card p-4 text-left hover:border-brand-300 dark:hover:border-brand-700 transition-all group"
                    >
                      <div className="flex items-center justify-between">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">
                            {report.original_filename}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium rounded-full ${
                              report.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                            }`}>
                              {report.status}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {report.row_count}×{report.col_count}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-brand-500 transition-colors shrink-0" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} />
    </div>
  )
}
