import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider, useAuth } from './hooks'
import AuthPage from './components/AuthPage'
import Dashboard from './components/Dashboard'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingSplash />
  if (!user) return <Navigate to="/auth" replace />
  return children
}

function LoadingSplash() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-950">
      <div className="text-center animate-fade-in">
        <h1 className="font-display text-4xl text-brand-600 dark:text-brand-400 mb-2">
          Sheetsense
        </h1>
        <div className="flex gap-1 justify-center mt-4">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="w-2 h-2 rounded-full bg-brand-500 animate-pulse-soft"
              style={{ animationDelay: `${i * 200}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <div className="grain">
        <Toaster
          position="top-right"
          toastOptions={{
            className: 'font-sans',
            style: { fontFamily: 'DM Sans' },
          }}
          richColors
          closeButton
        />
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </AuthProvider>
  )
}
