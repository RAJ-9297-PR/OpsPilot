// ─── OpsPilot Type Definitions ──────────────────────────────────────────────
// These interfaces model the *shape* of data the frontend consumes.
// They do NOT define business rules — those live in n8n workflows.

export type OperationStatus =
  | 'pending'
  | 'analyzing'
  | 'awaiting_approval'
  | 'approved'
  | 'rejected'
  | 'completed'
  | 'failed';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type TrendDirection = 'up' | 'down' | 'stable';

// ─── Executive Overview ──────────────────────────────────────────────────────
export interface KpiMetric {
  id: string;
  label: string;
  value: string | number;
  unit?: string;
  trend: TrendDirection;
  trendValue: string;
  description: string;
}

export interface OperationalSummary {
  totalOperations: number;
  pendingApprovals: number;
  completedToday: number;
  avgResolutionHours: number;
  successRate: number;
  criticalAlerts: number;
}

export interface ChartDataPoint {
  label: string;
  value: number;
  secondary?: number;
}

// ─── Operation Analysis ──────────────────────────────────────────────────────
export interface OperationalMetrics {
  orders_today: number;
  orders_yesterday: number;
  avg_processing_time: number;
  normal_processing_time: number;
  inventory_shortage_percent: number;
  staff_availability_percent: number;
  customer_complaints_change_percent: number;
}

export interface OperationAnalysisFormInput extends OperationalMetrics {
  operationTitle?: string;
  notes?: string;
  requestedBy?: string;
}

export interface BackendOperationDecision {
  case_id: string;
  execution_id: string;
  workflow_id?: string;
  resume_url?: string;
  bottleneck: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  root_cause: string;
  business_impact: string;
  recommended_action: string;
  confidence: number;
  risk_level: string;
  action_risk: string;
  approval_status: string;
  execution_status: string;
  action_type?: string;
  action_id?: string;
  action_status?: string;
  executed_at?: string | null;
  created_at: string;
  updated_at: string;
  isDemoData?: boolean;
  governance?: {
    risk_level: string;
    action_risk: string;
    execution_mode: string;
    human_approval_required: boolean;
  };
  execution?: {
    status: string;
    action: string;
    rejected_at: string;
  };
}

export interface AnalysisRequest {
  operationTitle: string;
  operationType: string;
  description: string;
  priority: RiskLevel;
  estimatedImpact?: string;
  affectedSystems?: string;
  requestedBy?: string;
}

export interface AnalysisRecommendation {
  id: string;
  action: string;
  rationale: string;
  confidence: number;        // 0–100
  requiresApproval: boolean;
}

export interface AnalysisResult {
  id: string;
  requestId: string;
  status: OperationStatus;
  riskLevel: RiskLevel;
  summary: string;
  recommendations: AnalysisRecommendation[];
  estimatedDuration: string;
  analysedAt: string;
  isDemoData: true;          // Always true — enforced at service layer
}

// ─── Decisions & Approvals ───────────────────────────────────────────────────
/** Legacy demo-only shape. Use BackendDecision for real data. */
export interface Decision {
  id: string;
  title: string;
  operationType: string;
  status: OperationStatus;
  riskLevel: RiskLevel;
  submittedBy: string;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  notes?: string;
  isDemoData: true;
}

/** Actual shape returned by n8n Data Table (operations_decisions) */
export interface BackendDecision {
  id: number;
  case_id: string;
  Bottleneck: string;
  severity: string;
  Root_cause: string;
  Business_impact: string;
  recommended_action: string;
  Confidence: number;
  risk_level: string;
  action_risk: string;
  Approval_status: string;
  Execution_status?: string;
  Execution_statud: string; // typo lives in backend — normalized in decisionsApi
  executed_at: string;
  createdAt: string;
  updatedAt: string;
  Execution_id: string;
  action_type?: string;
  action_id?: string | null;
  action_status?: string;
  resume_url?: string | null;
}

// ─── Replenishment ───────────────────────────────────────────────────────────
/** Legacy demo-only shape. Use BackendReplenishmentRequest for real data. */
export interface ReplenishmentRequest {
  id: string;
  itemName: string;
  category: string;
  currentStock: number;
  reorderPoint: number;
  requestedQty: number;
  supplier: string;
  estimatedCost: number;
  urgency: RiskLevel;
  status: OperationStatus;
  createdAt: string;
  isDemoData: true;
}

/** Actual shape returned by n8n Data Table (replenishment_requests) */
export interface BackendReplenishmentRequest {
  id: number;
  request_id: string;
  case_id: string;
  bottleneck: string;
  shortage_percent: number;
  recommended_action: string;
  priority: string;
  approval_status: string;
  request_status: string;
  created_at: string;
  updated_at: string;
  createdAt: string;
  updatedAt: string;
  update_reason?: string;
}

// ─── Outcome Monitoring ──────────────────────────────────────────────────────
/** Legacy demo-only shape. */
export interface OutcomeRecord {
  id: string;
  operationTitle: string;
  completedAt: string;
  plannedDuration: string;
  actualDuration: string;
  outcome: 'success' | 'partial' | 'failure';
  variance: number;          // percent
  notes: string;
  isDemoData: true;
}

/** Actual shape returned by n8n Data Table (operations_outcomes) */
export interface BackendOutcomeRecord {
  id: number;
  request_id: string;
  case_id: string;
  shortage_before: number;
  shortage_after: number;
  processing_time_before: number;
  processing_time_after: number;
  complaints_before: number;
  complaints_after: number;
  shortage_improvement: number;
  processing_time_improvement: number;
  complaint_improvement: number;
  outcome: string;
  outcome_quality: string;
  successful_metrics: number;
  total_metrics: number;
  evaluated_at: string;
  createdAt: string;
  updatedAt: string;
}

export interface OutcomeMetricSet {
  shortage_percent: number;
  processing_time: number;
  complaints_change_percent: number;
}

export interface OutcomeEvaluationInput {
  request_id: string;
  case_id: string;
  before_metrics: OutcomeMetricSet;
  after_metrics: OutcomeMetricSet;
}

export interface OutcomeEvaluationResponse {
  request_id: string;
  request_status: string;
  update_reason?: string;
  updated_at?: string;
  outcome?: string;
}

// ─── Audit Trail ─────────────────────────────────────────────────────────────
/** Legacy demo-only shape. */
export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  resource: string;
  resourceId: string;
  details: string;
  ipAddress?: string;
  isDemoData: true;
}

/** Actual shape returned by n8n Data Table (audit_log) */
export interface BackendAuditEntry {
  id: number;
  audit_id: string;
  case_id: string;
  execution_id: string;
  event_type: string;
  event_status: string;
  description: string;
  timestamp: string;
  createdAt: string;
  updatedAt: string;
}

export type ReplenishmentStatusValue =
  | 'CREATED'
  | 'IN_PROGRESS'
  | 'ORDER_PLACED'
  | 'RECEIVED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED';

export interface ServiceHealthItem {
  name: string;
  endpoint: string;
  status: 'online' | 'offline' | 'not_connected';
  detail: string;
}
