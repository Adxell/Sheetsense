import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth, useTheme } from '../hooks'
import { LogIn, UserPlus, Sun, Moon, Zap } from 'lucide-react'

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, register } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      if (isLogin) {
        await login(email, password)
        toast.success('Welcome back!')
      } else {
        await register(email, name, password)
        toast.success('Account created!')
      }
      navigate('/')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel - branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-brand-950 p-12 flex-col justify-between">
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 800 800">
            {Array.from({ length: 15 }).map((_, i) => (
              <circle
                key={i}
                cx={100 + (i * 50) % 700}
                cy={100 + (i * 73) % 600}
                r={20 + (i * 17) % 60}
                fill="none"
                stroke="white"
                strokeWidth="0.5"
              />
            ))}
          </svg>
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center backdrop-blur-sm">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-2xl text-white/90">Sheetsense</span>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <h2 className="font-display text-5xl text-white leading-tight">
            Transform your data<br />
            <span className="text-brand-200">into insights.</span>
          </h2>
          <p className="text-brand-100/80 text-lg max-w-md leading-relaxed">
            Upload any Excel file. Our AI analyzes your data and generates
            professional reports with native Excel charts — all in seconds.
          </p>
          <div className="flex gap-6 pt-4">
            {['OpenAI', 'Anthropic'].map(provider => (
              <div key={provider} className="flex items-center gap-2 text-brand-200/70 text-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-300" />
                {provider} supported
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-brand-200/40 text-xs">
          Open Source · Bring Your Own API Key
        </p>
      </div>

      {/* Right panel - form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-surface-50 dark:bg-surface-950">
        <div className="w-full max-w-md">
          <div className="flex justify-between items-center mb-10">
            <div className="lg:hidden flex items-center gap-2">
              <Zap className="w-5 h-5 text-brand-600" />
              <span className="font-display text-xl">Sheetsense</span>
            </div>
            <button onClick={toggle} className="btn-ghost p-2 rounded-lg ml-auto">
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <h1 className="text-2xl font-semibold mb-1">
            {isLogin ? 'Welcome back' : 'Create account'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mb-8 text-sm">
            {isLogin
              ? 'Enter your credentials to access your dashboard.'
              : 'Get started with Sheetsense in seconds.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium mb-1.5 text-slate-700 dark:text-slate-300">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="input-field"
                  placeholder="Your name"
                  required={!isLogin}
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-1.5 text-slate-700 dark:text-slate-300">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="input-field"
                placeholder="you@example.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5 text-slate-700 dark:text-slate-300">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="input-field"
                placeholder="Min 8 characters"
                required
                minLength={8}
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isLogin ? (
                <>
                  <LogIn className="w-4 h-4" /> Sign In
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" /> Create Account
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-brand-600 dark:text-brand-400 font-medium hover:underline"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
