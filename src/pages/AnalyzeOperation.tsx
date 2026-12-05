import { useState } from 'react'
import { submitOperationAnalysis } from '@/services/api/operationsApi'
import type { OperationAnalysisFormInput, BackendOperationDecision } from '@/types'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { cn } from '@/lib/utils'
import {
  Send, AlertTriangle, ShieldCheck,
  ChevronDown, ChevronUp, Activity,
  AlertOctagon, Sparkles,
} from 'lucide-react'

export default function AnalyzeOperation() {
  const [form, setForm] = useState<OperationAnalysisFormInput>({
    orders_today: 1250,
    orders_yesterday: 1000,
    avg_processing_time: 42,
    normal_processing_time: 30,
    inventory_shortage_percent: 14.5,
    staff_availability_percent: 82,
    customer_complaints_change_percent: 18,
    operationTitle: 'Warehouse Fulfillment Batch — Sector B',
    notes: 'Hydraulic fluid pressure sensors alerting intermittent drop.',
    requestedBy: 'Ops Shift Supervisor',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<BackendOperationDecision | null>(null)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [showOptionalContext, setShowOptionalContext] = useState(false)

  function validate(): boolean {
    const newErrors: Record<string, string> = {}

    if (form.orders_today === undefined || isNaN(form.orders_today) || form.orders_today < 0) {
      newErrors.orders_today = 'Orders today must be a positive number'
    }
    if (!form.orders_yesterday || isNaN(form.orders_yesterday) || form.orders_yesterday <= 0) {
      newErrors.orders_yesterday = 'Orders yesterday must be greater than 0'
    }
    if (form.avg_processing_time === undefined || isNaN(form.avg_processing_time) || form.avg_processing_time < 0) {
      newErrors.avg_processing_time = 'Average processing time cannot be negative'
    }
    if (!form.normal_processing_time || isNaN(form.normal_processing_time) || form.normal_processing_time <= 0) {
      newErrors.normal_processing_time = 'Standard processing time must be greater than 0'
    }
    if (
      form.inventory_shortage_percent === undefined ||
      isNaN(form.inventory_shortage_percent) ||
      form.inventory_shortage_percent < 0 ||
      form.inventory_shortage_percent > 100
    ) {
      newErrors.inventory_shortage_percent = 'Shortage rate must be between 0 and 100%'
    }
    if (
      form.staff_availability_percent === undefined ||
      isNaN(form.staff_availability_percent) ||
      form.staff_availability_percent < 0 ||
      form.staff_availability_percent > 100
    ) {
      newErrors.staff_availability_percent = 'Staff availability must be between 0 and 100%'
    }
    if (
      form.customer_complaints_change_percent === undefined ||
      isNaN(form.customer_complaints_change_percent)
    ) {
      newErrors.customer_complaints_change_percent = 'Complaints change % must be a valid number'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setGeneralError(null)

    if (!validate()) return

    try {
      setLoading(true)
      setResult(null)
      const res = await submitOperationAnalysis(form)
      setResult(res)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Analysis failed. Please check connection.'
      setGeneralError(msg)
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setForm({
      orders_today: 1000,
      orders_yesterday: 1000,
      avg_processing_time: 30,
      normal_processing_time: 30,
      inventory_shortage_percent: 4.0,
      staff_availability_percent: 92.0,
      customer_complaints_change_percent: 2.0,
      operationTitle: '',
      notes: '',
      requestedBy: '',
    })
    setErrors({})
    setResult(null)
    setGeneralError(null)
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Informational Callout */}
      <div className="flex items-start gap-3 p-4 bg-teal-50/70 border border-teal-200 rounded-xl">
        <Sparkles size={18} className="text-teal-700 mt-0.5 flex-shrink-0" aria-hidden="true" />
        <div className="text-sm">
          <p className="font-semibold text-teal-900">Operations Intelligence Engine (n8n + Ollama Qwen)</p>
          <p className="text-teal-800 mt-0.5 leading-relaxed">
            Submit warehouse and inventory operational metrics. The n8n backend executes mathematical KPI growth checks,
            triggers Ollama <code className="px-1.5 py-0.5 bg-teal-100 rounded text-teal-900 text-xs font-mono">qwen3:4b</code> for root cause discovery,
            evaluates action risks, and enforces governance approvals.
          </p>
        </div>
      </div>

      {generalError && (
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
          <AlertOctagon size={18} className="text-red-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Backend Communication Error</p>
            <p className="mt-0.5 text-xs text-red-700">{generalError}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* ── Form ──────────────────────────────────────────────────── */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-6 space-y-5"
          aria-label="Operational metrics analysis form"
          noValidate
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">Operational Metrics</h2>
              <p className="text-xs text-slate-500 mt-0.5">Inputs required for n8n anomaly detection & Ollama AI</p>
            </div>
            <span className="text-xs px-2.5 py-1 bg-slate-100 text-slate-600 font-medium rounded-full">
              Warehouse & Fulfillment
            </span>
          </div>

          {/* Group 1: Order Throughput */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              id="orders-today"
              label="Orders Today"
              required
              hint="Units processed during current cycle"
              error={errors.orders_today}
            >
              <input
                id="orders-today"
                type="number"
                min="0"
                value={form.orders_today}
                onChange={e => setForm(f => ({ ...f, orders_today: parseFloat(e.target.value) }))}
                className={inputClass(!!errors.orders_today)}
              />
            </Field>

            <Field
              id="orders-yesterday"
              label="Orders Yesterday"
              required
              hint="Baseline for order growth calculation"
              error={errors.orders_yesterday}
            >
              <input
                id="orders-yesterday"
                type="number"
                min="1"
                value={form.orders_yesterday}
                onChange={e => setForm(f => ({ ...f, orders_yesterday: parseFloat(e.target.value) }))}
                className={inputClass(!!errors.orders_yesterday)}
              />
            </Field>
          </div>

          {/* Group 2: Cycle Times */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              id="avg-processing-time"
              label="Avg Processing Time (mins)"
              required
              hint="Current measured station cycle"
              error={errors.avg_processing_time}
            >
              <input
                id="avg-processing-time"
                type="number"
                min="0"
                step="0.1"
                value={form.avg_processing_time}
                onChange={e => setForm(f => ({ ...f, avg_processing_time: parseFloat(e.target.value) }))}
                className={inputClass(!!errors.avg_processing_time)}
              />
            </Field>

            <Field
              id="normal-processing-time"
              label="Target Processing Time (mins)"
              required
              hint="SLA benchmark (triggers anomaly if >20% delay)"
              error={errors.normal_processing_time}
            >
              <input
                id="normal-processing-time"
                type="number"
                min="1"
                step="0.1"
                value={form.normal_processing_time}
                onChange={e => setForm(f => ({ ...f, normal_processing_time: parseFloat(e.target.value) }))}
                className={inputClass(!!errors.normal_processing_time)}
              />
            </Field>
          </div>

          {/* Group 3: Risks & Quality */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field
              id="inv-shortage"
              label="Inventory Shortage %"
              required
              hint="Flagged if >10%"
              error={errors.inventory_shortage_percent}
            >
              <input
                id="inv-shortage"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={form.inventory_shortage_percent}
                onChange={e => setForm(f => ({ ...f, inventory_shortage_percent: parseFloat(e.target.value) }))}
                className={inputClass(!!errors.inventory_shortage_percent)}
              />
            </Field>

            <Field
              id="staff-avail"
              label="Staff Availability %"
              required
              hint="Risk if <85%"
              error={errors.staff_availability_percent}
            >
              <input
                id="staff-avail"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={form.staff_availability_percent}
                onChange={e => setForm(f => ({ ...f, staff_availability_percent: parseFloat(e.target.value) }))}
                className={inputClass(!!errors.staff_availability_percent)}
              />
            </Field>

            <Field
              id="complaint-delta"
              label="Complaints Δ %"
              required
              hint="Anomaly if >15%"
              error={errors.customer_complaints_change_percent}
            >
              <input
                id="complaint-delta"
                type="number"
                step="0.1"
                value={form.customer_complaints_change_percent}
                onChange={e => setForm(f => ({ ...f, customer_complaints_change_percent: parseFloat(e.target.value) }))}
                className={inputClass(!!errors.customer_complaints_change_percent)}
              />
            </Field>
          </div>

          {/* Collapsible Section: Optional Context */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowOptionalContext(!showOptionalContext)}
              className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors"
            >
              <span>Operational Context & Tracking (Optional)</span>
              {showOptionalContext ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showOptionalContext && (
              <div className="p-4 space-y-4 bg-white border-t border-slate-200">
                <Field id="op-title" label="Operation Title">
                  <input
                    id="op-title"
                    type="text"
                    value={form.operationTitle || ''}
                    onChange={e => setForm(f => ({ ...f, operationTitle: e.target.value }))}
                    placeholder="e.g. Warehouse Line 2 Midday Rebalance"
                    className={inputClass(false)}
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field id="op-requester" label="Requester / Shift Lead">
                    <input
                      id="op-requester"
                      type="text"
                      value={form.requestedBy || ''}
                      onChange={e => setForm(f => ({ ...f, requestedBy: e.target.value }))}
                      placeholder="e.g. Floor Supervisor"
                      className={inputClass(false)}
                    />
                  </Field>

                  <Field id="op-notes" label="Operator Notes">
                    <input
                      id="op-notes"
                      type="text"
                      value={form.notes || ''}
                      onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                      placeholder="e.g. Conveyor belt calibration in progress"
                      className={inputClass(false)}
                    />
                  </Field>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
            <button
              type="submit"
              disabled={loading}
              className={cn(
                'flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium',
                'bg-teal-600 text-white transition-all shadow-sm',
                loading
                  ? 'opacity-60 cursor-not-allowed'
                  : 'hover:bg-teal-700 active:scale-95'
              )}
            >
              {loading ? (
                <LoadingSpinner size="sm" label="" />
              ) : (
                <Send size={15} aria-hidden="true" />
              )}
              {loading ? 'Evaluating via n8n & Ollama…' : 'Run Operational Analysis'}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 rounded-lg text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-all"
            >
              Reset
            </button>
          </div>
        </form>

        {/* ── Result Panel ───────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-4">
          {!result && !loading && (
            <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 flex flex-col items-center text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center">
                <ShieldCheck size={24} className="text-slate-400" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-slate-700">Analysis Results Awaiting Submission</p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Click "Run Operational Analysis" to pass metrics through the n8n anomaly engine and receive real-time Ollama Qwen bottleneck diagnoses.
              </p>
            </div>
          )}

          {loading && (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
              <LoadingSpinner size="lg" label="Processing through n8n workflow…" />
              <p className="text-xs text-slate-400">Executing KPI math, Ollama qwen3:4b inference & governance scoring</p>
            </div>
          )}

          {result && !loading && (
            <div className="animate-fade-in space-y-4">
              {/* Origin Banner */}
              <div
                className={cn(
                  'flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border',
                  result.isDemoData
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-teal-50 text-teal-800 border-teal-200'
                )}
              >
                <div className="flex items-center gap-1.5">
                  {result.isDemoData ? (
                    <>
                      <AlertTriangle size={14} className="text-amber-600" />
                      <span>Simulated Demo Result</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={14} className="text-teal-600" />
                      <span>Live Backend: n8n + Ollama Qwen</span>
                    </>
                  )}
                </div>
                <span className="font-mono text-[11px] opacity-75">{result.case_id}</span>
              </div>

              {/* Main Bottleneck & Severity Card */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Identified Bottleneck
                    </span>
                    <h3 className="text-base font-semibold text-slate-900 leading-snug">
                      {result.bottleneck}
                    </h3>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <span
                      className={cn(
                        'px-2.5 py-1 rounded-md text-xs font-semibold capitalize',
                        result.severity?.toLowerCase() === 'critical'
                          ? 'bg-red-100 text-red-800'
                          : result.severity?.toLowerCase() === 'high'
                          ? 'bg-orange-100 text-orange-800'
                          : result.severity?.toLowerCase() === 'medium'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-green-100 text-green-800'
                      )}
                    >
                      {result.severity} Severity
                    </span>
                  </div>
                </div>

                {/* Root Cause & Impact */}
                <div className="space-y-3 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <span className="font-semibold text-slate-700">Root Cause Diagnosis:</span>
                    <p className="text-slate-600 mt-0.5 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      {result.root_cause}
                    </p>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-700">Business Impact:</span>
                    <p className="text-slate-600 mt-0.5 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      {result.business_impact}
                    </p>
                  </div>
                </div>
              </div>

              {/* Recommendation & Confidence */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    AI Recommended Action
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <Activity size={13} className="text-teal-600" />
                    <span>{result.confidence}% confidence</span>
                  </div>
                </div>

                <div className="p-3 bg-teal-50/50 border border-teal-100 rounded-lg">
                  <p className="text-sm font-medium text-slate-800">{result.recommended_action}</p>
                </div>

                {/* Governance & Execution Card */}
                <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Governance Policy:</span>
                    <span className="font-medium text-slate-700">
                      {result.governance?.execution_mode || (result.approval_status === 'APPROVED' ? 'AUTO' : 'HUMAN_APPROVAL')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Action Consequence Risk:</span>
                    <span className={cn(
                      'font-medium',
                      result.action_risk?.toLowerCase() === 'high' ? 'text-red-600' : 'text-slate-700'
                    )}>
                      {result.action_risk || 'Low'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Approval Status:</span>
                    <span className={cn(
                      'font-mono font-semibold',
                      result.approval_status === 'AWAITING_APPROVAL'
                        ? 'text-amber-600'
                        : result.approval_status === 'REJECTED'
                        ? 'text-red-600'
                        : 'text-emerald-700'
                    )}>
                      {result.approval_status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Execution Status:</span>
                    <span className="font-mono text-teal-700 font-semibold">
                      {result.execution_status || 'RECORDED'}
                    </span>
                  </div>

                  {result.approval_status === 'AWAITING_APPROVAL' && (
                    <div className="mt-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                      Human approval is required before execution proceeds. Review this decision on the{' '}
                      <strong>Decisions &amp; Approvals</strong> page.
                    </div>
                  )}

                  {result.action_id && (
                    <div className="flex items-center justify-between pt-1 border-t border-dashed border-slate-200">
                      <span className="text-slate-500">Replenishment Action ID:</span>
                      <span className="font-mono text-xs font-bold text-slate-800">{result.action_id}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

interface FieldProps {
  id: string
  label: string
  required?: boolean
  error?: string
  hint?: string
  children: React.ReactNode
}

function Field({ id, label, required, error, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-semibold text-slate-700">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-slate-400 leading-tight">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-[11px] text-red-600 font-medium" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function inputClass(hasError: boolean) {
  return cn(
    'w-full px-3 py-2 text-sm rounded-lg border bg-white transition-all',
    'focus:outline-none focus:ring-2',
    hasError
      ? 'border-red-400 focus:ring-red-400/20'
      : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
  )
}
