/**
 * Sheetsense - API Service
 * Handles all backend communication with auth headers and AI provider config.
 */

const API_BASE = import.meta.env.VITE_API_URL || ''

function getAuthHeaders() {
  const token = localStorage.getItem('sheetsense_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function getAIHeaders() {
  const settings = JSON.parse(localStorage.getItem('sheetsense_ai_settings') || '{}')
  const headers = {}
  if (settings.apiKey) headers['X-AI-Token'] = settings.apiKey
  if (settings.provider) headers['X-AI-Provider'] = settings.provider
  if (settings.model) headers['X-AI-Model'] = settings.model
  return headers
}

async function handleResponse(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(body.detail || `HTTP ${res.status}`)
  }
  return res.json()
}

export const api = {
  // Auth
  async register(email, name, password) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, password }),
    })
    return handleResponse(res)
  },

  async login(email, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    return handleResponse(res)
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { ...getAuthHeaders() },
    })
    return handleResponse(res)
  },

  // Reports
  async processFile(file, onProgress) {
    const formData = new FormData()
    formData.append('file', file)

    const res = await fetch(`${API_BASE}/reports/process`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
        ...getAIHeaders(),
      },
      body: formData,
    })
    return handleResponse(res)
  },

  async listReports() {
    const res = await fetch(`${API_BASE}/reports`, {
      headers: { ...getAuthHeaders() },
    })
    return handleResponse(res)
  },

  async getReport(reportId) {
    const res = await fetch(`${API_BASE}/reports/${reportId}`, {
      headers: { ...getAuthHeaders() },
    })
    return handleResponse(res)
  },

  getDownloadUrl(reportId) {
    return `${API_BASE}/reports/${reportId}/download`
  },

  async downloadReport(reportId) {
    const res = await fetch(`${API_BASE}/reports/${reportId}/download`, {
      headers: { ...getAuthHeaders() },
    })
    if (!res.ok) throw new Error('Download failed')
    return res.blob()
  },
}
