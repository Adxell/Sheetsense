import { useState } from 'react'
import { X, Key, Cpu, Check } from 'lucide-react'
import { toast } from 'sonner'
import { useAISettings } from '../hooks'

const MODELS = {
  openai: [
    { value: 'gpt-4o', label: 'GPT-4o' },
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
    { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
  ],
  anthropic: [
    { value: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
    { value: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5' },
  ],
  gemini: [
    { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
    { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
  ],
}

export default function SettingsModal({ open, onClose }) {
  const { settings, save } = useAISettings()
  const [provider, setProvider] = useState(settings.provider)
  const [model, setModel] = useState(settings.model)
  const [apiKey, setApiKey] = useState(settings.apiKey)

  if (!open) return null

  function handleProviderChange(p) {
    setProvider(p)
    setModel(MODELS[p][0].value)
  }

  function handleSave() {
    if (!apiKey.trim()) {
      toast.error('Please enter an API key')
      return
    }
    save({ provider, model, apiKey: apiKey.trim() })
    toast.success('AI settings saved')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg card p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
              <Cpu className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            </div>
            <h2 className="text-lg font-semibold">AI Configuration</h2>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Provider selection */}
        <div className="mb-5">
          <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
            Provider
          </label>
          <div className="grid grid-cols-3 gap-2">
            {['openai', 'anthropic', 'gemini'].map(p => (
              <button
                key={p}
                onClick={() => handleProviderChange(p)}
                className={`px-4 py-3 rounded-lg border-2 text-sm font-medium transition-all ${
                  provider === p
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  {provider === p && <Check className="w-3.5 h-3.5" />}
                  {p === 'openai' ? 'OpenAI' : p === 'anthropic' ? 'Anthropic' : 'Gemini'}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Model selection */}
        <div className="mb-5">
          <label className="block text-sm font-medium mb-1.5 text-slate-700 dark:text-slate-300">
            Model
          </label>
          <select
            value={model}
            onChange={e => setModel(e.target.value)}
            className="input-field"
          >
            {MODELS[provider].map(m => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {/* API Key */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-1.5 text-slate-700 dark:text-slate-300">
            API Key
          </label>
          <div className="relative">
            <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="password"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              className="input-field pl-10"
              placeholder={provider === 'openai' ? 'sk-...' : provider === 'anthropic' ? 'sk-ant-...' : 'AIza...'}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-500 mt-1.5">
            Your key is stored locally in your browser and sent directly to {provider === 'openai' ? 'OpenAI' : provider === 'anthropic' ? 'Anthropic' : 'Google'}.
          </p>
        </div>

        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button onClick={handleSave} className="btn-primary">
            Save Settings
          </button>
        </div>
      </div>
    </div>
  )
}
