import { useEffect, useState } from 'react'
import { submitOperationAnalysis } from '@/services/api/operationsApi'
import type { OperationAnalysisFormInput, BackendOperationDecision } from '@/types'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { ScrollReveal } from '@/components/shared/InteractivePrimitives'
import { useToast } from '@/components/shared/toast'
import { cn, severityPillStyle } from '@/lib/utils'
import {
  Send,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Activity,
  AlertOctagon,
  CheckCircle2,
  Cpu,
} from 'lucide-react'

const ANALYSIS_STAGES = [
  { label: 'Webhook dispatch', detail: 'POST /webhook/operations' },
  { label: 'KPI & anomaly rules', detail: 'Shortage, cycle delay, complaint delta' },
  { label: 'Ollama qwen3:4b diagnosis', detail: 'Generating bottleneck & action plan' },
  { label: 'Governance routing', detail: 'Severity check & audit log write' },
]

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

  const { showToast } = useToast()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [pipelineStage, setPipelineStage] = useState(0)
  const [result, setResult] = useState<BackendOperationDecision | null>(null)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [showOptionalContext, setShowOptionalContext] = useState(false)

  useEffect(() => {
    if (!loading) return
    const t1 = window.setTimeout(() => setPipelineStage(1), 420)
    const t2 = window.setTimeout(() => setPipelineStage(2), 1150)
    const t3 = window.setTimeout(() => setPipelineStage(3), 2300)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
    }
  }, [loading])

  function validate(): boolean {
    const newErrors: Record<string, string> = {}

    if (form.orders_today === undefined || isNaN(form.orders_today) || form.orders_today < 0) {
      newErrors.orders_today = 'Orders today must be 0 or greater'
    }
    if (!form.orders_yesterday || isNaN(form.orders_yesterday) || form.orders_yesterday <= 0) {
      newErrors.orders_yesterday = 'Orders yesterday must be greater than 0'
    }
    if (form.avg_processing_time === undefined || isNaN(form.avg_processing_time) || form.avg_processing_time < 0) {
      newErrors.avg_processing_time = 'Processing time cannot be negative'
    }
    if (!form.normal_processing_time || isNaN(form.normal_processing_time) || form.normal_processing_time <= 0) {
      newErrors.normal_processing_time = 'Target processing time must be greater than 0'
    }
    if (
      form.inventory_shortage_percent === undefined ||
      isNaN(form.inventory_shortage_percent) ||
      form.inventory_shortage_percent < 0 ||
      form.inventory_shortage_percent > 100
    ) {
      newErrors.inventory_shortage_percent = 'Enter a percentage between 0 and 100'
    }
    if (
      form.staff_availability_percent === undefined ||
      isNaN(form.staff_availability_percent) ||
      form.staff_availability_percent < 0 ||
      form.staff_availability_percent > 100
    ) {
      newErrors.staff_availability_percent = 'Enter a percentage between 0 and 100'
    }
    if (
      form.customer_complaints_change_percent === undefined ||
      isNaN(form.customer_complaints_change_percent)
    ) {
      newErrors.customer_complaints_change_percent = 'Enter a numeric percentage change'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    setPipelineStage(0)
    setLoading(true)
    setGeneralError(null)
    try {
      const response = await submitOperationAnalysis(form)
      setResult(response)
      showToast({
        type: 'success',
        title: `Diagnosis complete · ${response.case_id}`,
        description: `${response.bottleneck} (${response.severity})`,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Analysis failed — check n8n connection'
      setGeneralError(msg)
      showToast({ type: 'error', title: 'Operation analysis failed', description: msg })
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setForm({
      orders_today: 120,
      orders_yesterday: 100,
      avg_processing_time: 6.5,
      normal_processing_time: 6.0,
      inventory_shortage_percent: 4.0,
      staff_availability_percent: 92,
      customer_complaints_change_percent: 2,
      operationTitle: '',
      notes: '',
      requestedBy: '',
    })
    setErrors({})
    setResult(null)
    setGeneralError(null)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal text-[#ededed] tracking-tight">
            Analyze <span className="text-[#6e6e73]">Operation</span>
          </h1>
          <p className="text-xs text-[#6e6e73] mt-1">
            Submit warehouse telemetry for n8n anomaly detection and Ollama qwen3:4b diagnosis
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1A1A1D] border border-white/[0.08] font-mono text-xs text-[#9e9ea4] self-start sm:self-auto">
          <Cpu size={14} strokeWidth={1.5} className="text-[#ededed]" /> qwen3:4b + governance
        </span>
      </div>

      {generalError && (
        <div
          className="flex items-start gap-3 p-4 rounded-xl bg-[#e5484d]/10 border border-[#e5484d]/25 text-[#e5484d] text-xs"
          role="alert"
        >
          <AlertOctagon size={16} strokeWidth={1.5} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Submission failed</p>
            <p className="mt-1 text-[#9e9ea4]">{generalError}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-3 card-surface card-spotlight p-6 space-y-5"
          aria-label="Operational metrics analysis form"
          noValidate
        >
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <div>
              <h2 className="text-sm font-medium text-[#ededed]">Operational metrics</h2>
              <p className="text-xs text-[#6e6e73] mt-0.5">
                Seven baseline inputs evaluated by the n8n workflow
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 bg-[#232328] border border-white/[0.08] text-[#9e9ea4] rounded-md">
              Warehouse
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field id="orders-today" label="Orders today" required hint="Units processed in current cycle" error={errors.orders_today}>
              <input
                id="orders-today"
                type="number"
                min="0"
                value={form.orders_today}
                onChange={e => setForm(f => ({ ...f, orders_today: parseFloat(e.target.value) }))}
                className={inputClass(!!errors.orders_today)}
              />
            </Field>

            <Field id="orders-yesterday" label="Orders yesterday" required hint="Baseline for throughput comparison" error={errors.orders_yesterday}>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field id="avg-processing-time" label="Avg processing time (min)" required hint="Measured cycle duration" error={errors.avg_processing_time}>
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

            <Field id="normal-processing-time" label="Target processing time (min)" required hint="SLA benchmark (flagged above 20% delay)" error={errors.normal_processing_time}>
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field id="inv-shortage" label="Inventory shortage %" required hint="Flagged above 10%" error={errors.inventory_shortage_percent}>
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

            <Field id="staff-avail" label="Staff availability %" required hint="Risk below 85%" error={errors.staff_availability_percent}>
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

            <Field id="complaint-delta" label="Complaints delta %" required hint="Anomaly above 15%" error={errors.customer_complaints_change_percent}>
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

          <div className="border border-white/[0.08] rounded-xl overflow-hidden bg-[#141416]">
            <button
              type="button"
              onClick={() => setShowOptionalContext(!showOptionalContext)}
              className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-white/[0.03] text-[#9e9ea4] text-xs font-medium transition-colors duration-150"
            >
              <span>Optional context &amp; tracking</span>
              {showOptionalContext ? <ChevronUp size={15} strokeWidth={1.5} /> : <ChevronDown size={15} strokeWidth={1.5} />}
            </button>

            {showOptionalContext && (
              <div className="p-4 space-y-4 border-t border-white/[0.08]">
                <Field id="op-title" label="Operation title">
                  <input
                    id="op-title"
                    type="text"
                    value={form.operationTitle || ''}
                    onChange={e => setForm(f => ({ ...f, operationTitle: e.target.value }))}
                    placeholder="Warehouse Line 2 midday rebalance"
                    className={inputClass(false)}
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field id="op-requester" label="Shift lead">
                    <input
                      id="op-requester"
                      type="text"
                      value={form.requestedBy || ''}
                      onChange={e => setForm(f => ({ ...f, requestedBy: e.target.value }))}
                      placeholder="Floor supervisor"
                      className={inputClass(false)}
                    />
                  </Field>

                  <Field id="op-notes" label="Notes">
                    <input
                      id="op-notes"
                      type="text"
                      value={form.notes || ''}
                      onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                      placeholder="Conveyor calibration in progress"
                      className={inputClass(false)}
                    />
                  </Field>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 pt-2 border-t border-white/[0.08]">
            <button
              type="submit"
              disabled={loading}
              className={cn(
                'inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs font-medium transition-colors duration-150',
                'bg-[#ededed] text-[#111113]',
                loading ? 'opacity-60 cursor-not-allowed' : 'hover:bg-white active:scale-[0.98]'
              )}
            >
              {loading ? <LoadingSpinner size="sm" label="" /> : <Send size={14} strokeWidth={1.5} aria-hidden="true" />}
              {loading ? 'Evaluating…' : 'Run analysis'}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="h-9 px-4 rounded-lg text-xs font-medium text-[#9e9ea4] hover:text-[#ededed] hover:bg-white/[0.05] transition-colors duration-150"
            >
              Reset
            </button>
          </div>
        </form>

        <div className="lg:col-span-2 space-y-4">
          {!result && !loading && (
            <div className="card-surface border-dashed border-white/[0.12] p-8 flex flex-col items-center text-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#232328] border border-white/[0.08] flex items-center justify-center">
                <ShieldCheck size={18} strokeWidth={1.5} className="text-[#6e6e73]" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-[#ededed]">Awaiting submission</p>
              <p className="text-xs text-[#6e6e73] leading-relaxed max-w-xs">
                Submit operational metrics to run the n8n KPI rules, <code className="font-mono text-[#9e9ea4]">qwen3:4b</code> inference, and governance check
              </p>
            </div>
          )}

          {loading && (
            <div className="glass-panel p-6 space-y-4 animate-pop-morph">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                <div className="flex items-center gap-2.5">
                  <LoadingSpinner size="sm" label="" />
                  <span className="text-xs font-medium text-[#ededed]">Running n8n pipeline…</span>
                </div>
                <span className="font-mono text-[11px] text-[#6e6e73] tabular-nums">
                  Stage {pipelineStage + 1}/{ANALYSIS_STAGES.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {ANALYSIS_STAGES.map((stage, idx) => {
                  const done = idx < pipelineStage
                  const active = idx === pipelineStage
                  return (
                    <div
                      key={stage.label}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all duration-300',
                        active
                          ? 'bg-white/[0.06] border-white/[0.18]'
                          : done
                          ? 'bg-[#4cc38a]/[0.06] border-[#4cc38a]/25'
                          : 'bg-white/[0.02] border-white/[0.06] opacity-55'
                      )}
                    >
                      <span className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                        {done ? (
                          <CheckCircle2 size={15} strokeWidth={1.75} className="text-[#4cc38a]" />
                        ) : active ? (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#60a5fa] shadow-[0_0_10px_#60a5fa] animate-pulse" />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-white/[0.2]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#ededed]">{stage.label}</p>
                        <p className="text-[11px] text-[#6e6e73] truncate">{stage.detail}</p>
                      </div>
                      <span className="font-mono text-[10px] text-[#6e6e73] flex-shrink-0">
                        {done ? 'DONE' : active ? 'ACTIVE' : 'QUEUED'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {result && !loading && (
            <div className="animate-fade-in space-y-4">
              <div
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs border bg-[#1A1A1D] text-[#9e9ea4] border-white/[0.08]"
              >
                <div className="flex items-center gap-2">
                  {result.isDemoData ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#9e9ea4]" />
                      <span className="text-[#ededed] font-medium">Preview Environment</span>
                      <span className="text-[#6e6e73]">· Simulated output</span>
                    </>
                  ) : (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
                      <span className="text-[#ededed] font-medium">Live execution</span>
                    </>
                  )}
                </div>
                <span className="font-mono text-[11px] text-[#9e9ea4]">{result.case_id}</span>
              </div>

              <ScrollReveal>
                <div className="card-surface card-spotlight p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-xs text-[#6e6e73]">Identified bottleneck</span>
                    <h3 className="text-base font-medium text-[#ededed] capitalize leading-snug">
                      {result.bottleneck}
                    </h3>
                  </div>
                  <span className={cn('px-2 py-0.5 rounded-md text-xs font-medium capitalize flex-shrink-0', severityPillStyle(result.severity))}>
                    {result.severity}
                  </span>
                </div>

                <div className="space-y-3 pt-3 border-t border-white/[0.08] text-xs">
                  <div>
                    <span className="font-medium text-[#9e9ea4]">Root cause</span>
                    <p className="text-[#ededed] mt-1 leading-relaxed bg-[#141416] p-3 rounded-xl border border-white/[0.08]">
                      {result.root_cause}
                    </p>
                  </div>

                  <div>
                    <span className="font-medium text-[#9e9ea4]">Business impact</span>
                    <p className="text-[#ededed] mt-1 leading-relaxed bg-[#141416] p-3 rounded-xl border border-white/[0.08]">
                      {result.business_impact}
                    </p>
                  </div>
                </div>
              </div>
              </ScrollReveal>

              <ScrollReveal delayMs={60}>
              <div className="card-surface card-spotlight p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-medium text-[#9e9ea4]">
                    Recommended action
                  </h4>
                  <div className="flex items-center gap-1.5 font-mono text-xs text-[#ededed] tabular-nums">
                    <Activity size={14} strokeWidth={1.5} className="text-[#4cc38a]" />
                    <span>{result.confidence}% confidence</span>
                  </div>
                </div>

                <div className="p-3 bg-[#141416] border border-white/[0.1] rounded-xl">
                  <p className="text-xs sm:text-sm font-normal text-[#ededed] leading-relaxed">
                    {result.recommended_action}
                  </p>
                </div>

                <div className="pt-2 border-t border-white/[0.08] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#6e6e73]">Governance mode</span>
                    <span className="font-mono text-[#ededed]">
                      {result.governance?.execution_mode || (result.approval_status === 'APPROVED' ? 'AUTO' : 'HUMAN_APPROVAL')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#6e6e73]">Consequence risk</span>
                    <span className={cn(
                      'font-medium',
                      result.action_risk?.toLowerCase() === 'high' ? 'text-[#e5484d]' : 'text-[#ededed]'
                    )}>
                      {result.action_risk || 'Low'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#6e6e73]">Approval status</span>
                    <span className={cn(
                      'font-mono font-medium',
                      result.approval_status === 'AWAITING_APPROVAL'
                        ? 'text-[#eab308]'
                        : result.approval_status === 'REJECTED'
                        ? 'text-[#e5484d]'
                        : 'text-[#4cc38a]'
                    )}>
                      {result.approval_status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#6e6e73]">Execution status</span>
                    <span className="font-mono text-[#9e9ea4] font-medium">
                      {result.execution_status || 'RECORDED'}
                    </span>
                  </div>

                  {result.approval_status === 'AWAITING_APPROVAL' && (
                    <div className="mt-2 p-3 rounded-xl bg-[#eab308]/10 border border-[#eab308]/25 text-[#eab308] text-xs leading-relaxed">
                      Human sign-off required before execution proceeds. Review in Decisions &amp; approvals
                    </div>
                  )}

                  {result.action_id && (
                    <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
                      <span className="text-[#6e6e73]">Replenishment ID</span>
                      <span className="font-mono text-xs font-medium text-[#ededed]">{result.action_id}</span>
                    </div>
                  )}
                </div>
              </div>
              </ScrollReveal>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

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
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-[#9e9ea4]">
        {label}
        {required && <span className="text-[#e5484d] ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-[#6e6e73] leading-tight">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-[11px] text-[#e5484d]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function inputClass(hasError: boolean) {
  return cn(
    'w-full h-9 px-3 text-sm text-[#ededed] placeholder:text-[#6e6e73] rounded-lg border bg-[#232328] transition-colors duration-150 tabular-nums',
    'focus:outline-none',
    hasError
      ? 'border-[#e5484d]'
      : 'border-white/[0.08] focus:border-white/[0.24]'
  )
}
