import { useState, useMemo } from 'react'
import { Download, FileText, BarChart3, Table2, Code2, ArrowLeft, TrendingUp, Hash } from 'lucide-react'
import { toast } from 'sonner'
import ReactMarkdown from 'react-markdown'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { api } from '../services/api'

const CHART_COLORS = ['#3b8bff', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316']

export default function ReportView({ report, onBack }) {
  const [activeTab, setActiveTab] = useState('summary')
  const [downloading, setDownloading] = useState(false)

  const schema = report.schema || {}
  const numericCols = schema.numeric_columns || []
  const categoricalCols = schema.categorical_columns || []
  const previewRows = schema.preview_rows || []

  // Build chart data from preview rows
  const chartData = useMemo(() => {
    if (!previewRows.length) return []
    return previewRows.map((row, i) => ({
      name: categoricalCols.length ? String(row[categoricalCols[0]] || `Row ${i + 1}`) : `Row ${i + 1}`,
      ...numericCols.reduce((acc, col) => {
        acc[col] = parseFloat(row[col]) || 0
        return acc
      }, {}),
    }))
  }, [previewRows, numericCols, categoricalCols])

  // Pie chart data for first numeric column
  const pieData = useMemo(() => {
    if (!chartData.length || !numericCols.length) return []
    return chartData.slice(0, 6).map((item, i) => ({
      name: item.name,
      value: Math.abs(item[numericCols[0]] || 0),
      fill: CHART_COLORS[i % CHART_COLORS.length],
    }))
  }, [chartData, numericCols])

  async function handleDownload() {
    setDownloading(true)
    try {
      const blob = await api.downloadReport(report.report_id)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Sheetsense_Report.xlsx`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Report downloaded!')
    } catch (err) {
      toast.error('Download failed: ' + err.message)
    } finally {
      setDownloading(false)
    }
  }

  const tabs = [
    { id: 'summary', label: 'AI Summary', icon: FileText },
    { id: 'charts', label: 'Quick Viz', icon: BarChart3 },
    { id: 'data', label: 'Data Preview', icon: Table2 },
    { id: 'code', label: 'Generated Code', icon: Code2 },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-ghost p-2 rounded-lg">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-xl font-semibold">Report Analysis</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {report.row_count} rows × {report.col_count} columns
            </p>
          </div>
        </div>
        <button onClick={handleDownload} disabled={downloading} className="btn-primary">
          {downloading ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          Download Enhanced Excel
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Rows', value: report.row_count, icon: Hash, color: 'text-brand-600 dark:text-brand-400' },
          { label: 'Columns', value: report.col_count, icon: Table2, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Numeric', value: numericCols.length, icon: TrendingUp, color: 'text-amber-600 dark:text-amber-400' },
          { label: 'Categorical', value: categoricalCols.length, icon: FileText, color: 'text-purple-600 dark:text-purple-400' },
        ].map(stat => (
          <div key={stat.label} className="card p-4">
            <div className="flex items-center gap-2 mb-1">
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                {stat.label}
              </span>
            </div>
            <p className="text-2xl font-semibold">{stat.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="card overflow-hidden">
        <div className="flex border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium whitespace-nowrap transition-all border-b-2 ${
                activeTab === tab.id
                  ? 'border-brand-500 text-brand-600 dark:text-brand-400 bg-brand-50/50 dark:bg-brand-950/20'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'summary' && <SummaryTab summary={report.ai_summary} />}
          {activeTab === 'charts' && <ChartsTab data={chartData} numericCols={numericCols} pieData={pieData} />}
          {activeTab === 'data' && <DataTab rows={previewRows} columns={schema.columns || []} />}
          {activeTab === 'code' && <CodeTab code={report.generated_code} />}
        </div>
      </div>
    </div>
  )
}

function SummaryTab({ summary }) {
  if (!summary) return <EmptyState text="No AI summary available." />
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-display prose-p:text-slate-600 dark:prose-p:text-slate-300">
      <ReactMarkdown>{summary}</ReactMarkdown>
    </div>
  )
}

function ChartsTab({ data, numericCols, pieData }) {
  if (!data.length || !numericCols.length) {
    return <EmptyState text="No numeric data available for visualization." />
  }

  return (
    <div className="space-y-8">
      {/* Bar Chart */}
      <div>
        <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wide">
          Bar Chart — {numericCols.slice(0, 3).join(', ')}
        </h3>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-200 dark:text-slate-800" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: '8px',
                backdropFilter: 'blur(20px)',
              }}
            />
            <Legend />
            {numericCols.slice(0, 3).map((col, i) => (
              <Bar key={col} dataKey={col} fill={CHART_COLORS[i]} radius={[4, 4, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Line Chart */}
      {numericCols.length >= 1 && (
        <div>
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wide">
            Trend Line
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-200 dark:text-slate-800" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              {numericCols.slice(0, 3).map((col, i) => (
                <Line
                  key={col}
                  type="monotone"
                  dataKey={col}
                  stroke={CHART_COLORS[i]}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Pie Chart */}
      {pieData.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wide">
            Distribution — {numericCols[0]}
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                outerRadius={110}
                dataKey="value"
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
              >
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

function DataTab({ rows, columns }) {
  if (!rows.length) return <EmptyState text="No preview data available." />

  const cols = columns.length ? columns.map(c => c.name) : Object.keys(rows[0] || {})

  return (
    <div className="overflow-x-auto -mx-6 px-6">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800">
            {cols.map(col => (
              <th
                key={col}
                className="text-left px-3 py-2.5 font-medium text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-surface-850 transition-colors"
            >
              {cols.map(col => (
                <td key={col} className="px-3 py-2.5 whitespace-nowrap font-mono text-xs">
                  {String(row[col] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-slate-400 mt-3">Showing first {rows.length} rows (preview)</p>
    </div>
  )
}

function CodeTab({ code }) {
  if (!code) return <EmptyState text="No generated code available." />

  return (
    <div className="relative">
      <div className="absolute top-3 right-3 z-10">
        <button
          onClick={() => {
            navigator.clipboard.writeText(code)
            toast.success('Code copied to clipboard')
          }}
          className="btn-ghost text-xs py-1 px-2.5"
        >
          Copy
        </button>
      </div>
      <pre className="bg-slate-950 text-slate-200 rounded-lg p-5 overflow-x-auto text-xs leading-relaxed font-mono max-h-[500px]">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function EmptyState({ text }) {
  return (
    <div className="text-center py-12 text-slate-400">
      <p className="text-sm">{text}</p>
    </div>
  )
}
