import { useCallback, useEffect, useState } from 'react'
import { checkPlatformHealth } from '@/services/api/healthApi'
import { DATA_BASE_URL, N8N_BASE_URL, USE_DEMO_DATA } from '@/services/api/apiClient'
import type { ServiceHealthItem } from '@/types'
import { CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react'

const PREFS_KEY = 'opspilot_ui_prefs'

interface UiPrefs {
  defaultFilterPendingOnly: boolean
  compactTables: boolean
}

function loadPrefs(): UiPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (raw) return JSON.parse(raw) as UiPrefs
  } catch {
    // Ignore storage errors
  }
  return { defaultFilterPendingOnly: false, compactTables: false }
}

/**
 * Settings page — live service health diagnostics, runtime proxy config,
 * and non-secret display preferences. Never stores credentials in browser storage.
 */
export default function Settings() {
  const [services, setServices] = useState<ServiceHealthItem[]>([])
  const [checking, setChecking] = useState(true)
  const [prefs, setPrefs] = useState<UiPrefs>(loadPrefs)

  const runHealthCheck = useCallback(async () => {
    setChecking(true)
    const results = await checkPlatformHealth()
    setServices(results)
    setChecking(false)
  }, [])

  useEffect(() => {
    let active = true
    void checkPlatformHealth().then(res => {
      if (active) {
        setServices(res)
        setChecking(false)
      }
    })
    return () => {
      active = false
    }
  }, [])

  function updatePref<K extends keyof UiPrefs>(key: K, val: UiPrefs[K]) {
    const next = { ...prefs, [key]: val }
    setPrefs(next)
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage errors
    }
  }

  const webhookPath = import.meta.env.VITE_OPERATIONS_WEBHOOK_PATH || '/webhook/operations'

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      {/* Live Backend Diagnostics */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Backend Service Health</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live connectivity probes routed through the Vite development proxy
            </p>
          </div>
          <button
            type="button"
            onClick={() => void runHealthCheck()}
            disabled={checking}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs text-slate-600 transition-colors"
          >
            <RefreshCw size={12} className={checking ? 'animate-spin' : ''} />
            {checking ? 'Checking…' : 'Re-check'}
          </button>
        </div>

        <div className="space-y-3">
          {services.map(svc => (
            <div
              key={svc.name}
              className="flex items-center justify-between gap-4 p-3.5 rounded-lg border border-slate-100 bg-slate-50/70"
            >
              <div>
                <p className="text-sm font-medium text-slate-800">{svc.name}</p>
                <p className="text-xs font-mono text-slate-400 mt-0.5">{svc.endpoint}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 max-w-xs truncate">{svc.detail}</span>
                {svc.status === 'online' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                    <CheckCircle2 size={12} /> Online
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                    <XCircle size={12} /> Offline
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Runtime Environment Configuration (Read-only, non-secret) */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-sm font-semibold text-slate-800 mb-3">Active Runtime Configuration</h2>
        <div className="divide-y divide-slate-100">
          <SettingRow
            label="Data Mode (VITE_USE_DEMO_DATA)"
            value={USE_DEMO_DATA ? 'Demo Mode (true)' : 'Live Backend (false)'}
            note="Controls whether pages call live n8n/SQLite bridges or simulated fixtures."
          />
          <SettingRow
            label="n8n Proxy Base (VITE_API_BASE_URL)"
            value={N8N_BASE_URL}
            note="Proxied by Vite to http://localhost:5678 in local development."
          />
          <SettingRow
            label="SQLite Read Bridge (VITE_DATA_API_BASE_URL)"
            value={DATA_BASE_URL}
            note="Proxied by Vite to http://localhost:3002 (backend-reference/read-server.cjs)."
          />
          <SettingRow
            label="Operations Webhook Path"
            value={webhookPath}
            note="Target n8n trigger for Analyze Operation submissions."
          />
        </div>
      </div>

      {/* Non-Secret UI Preferences + Security Note */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-800">Display Preferences</h2>

        <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-slate-700">Compact Table Density</p>
            <p className="text-xs text-slate-400">Stored locally for UI preference only</p>
          </div>
          <input
            type="checkbox"
            checked={prefs.compactTables}
            onChange={e => updatePref('compactTables', e.target.checked)}
            className="h-4 w-4 accent-teal-600"
          />
        </label>

        <div className="flex items-start gap-3 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
          <ShieldCheck size={16} className="text-teal-600 mt-0.5 flex-shrink-0" />
          <p>
            <strong>Security Boundary:</strong> API keys, n8n encryption keys, and database credentials are
            never stored in browser code, <code className="font-mono">VITE_</code> variables, or{' '}
            <code className="font-mono">localStorage</code>. All backend writes execute server-side in n8n.
          </p>
        </div>
      </div>
    </div>
  )
}

function SettingRow({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <p className="text-xs text-slate-400 mt-0.5">{note}</p>
      </div>
      <span className="text-xs font-mono text-slate-700 bg-slate-100 px-2.5 py-1 rounded whitespace-nowrap">
        {value}
      </span>
    </div>
  )
}
