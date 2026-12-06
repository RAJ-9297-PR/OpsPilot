# OpsPilot — n8n Backend Architecture & Integration Analysis

> **Document Status**: Implemented Architecture Specification (Synced through Milestone 2F)  
> **Source Artifact**: `backend-reference/Backend OPSPILOT.json` (79-node consolidated workflow export; original 72-node backup in `Backend OPSPILOT.original.backup.json`)  
> **Scope**: Structural analysis, execution tracing, API contracts, data model, security, and frontend integration strategy.

---

## 1. Executive Architecture Overview

The OpsPilot backend is implemented as a **single, consolidated n8n workflow** containing 72 nodes. Rather than multiple disconnected workflows, it integrates multi-stage operational decision logic, local AI inference, governance policies, human approval checkpoints, inventory replenishment orchestration, post-execution outcome monitoring, and persistent audit logging into a unified pipeline.

### Core Ecosystem Components
1. **n8n Workflow Engine**: Hosts all webhook triggers, business rules, approval state management, and persistence operations.
2. **Ollama LLM Host (`http://127.0.0.1:11434`)**: Serves `qwen3:4b` using JSON schema-enforced structured chat outputs (`format: { type: "object", ... }`).
3. **n8n Native Data Tables**: Acts as the backend persistence store across four dedicated operational tables:
   - `operations_decisions` (Table ID: `A7FbIqNQIwiifI2w`)
   - `replenishment_requests` (Table ID: `I0IRp7rRoPOkKZZj`)
   - `operations_outcomes` (Table ID: `x1NbwAuVVQ1vlqkR`)
   - `audit_log` (Table ID: `NTgBB7BJVDIL4dP5`)
4. **React Frontend (OpsPilot Dashboard)**: Consumes webhooks and presents operational metrics, decision queues, and audit trails.

---

## 2. Consolidated Workflow Architecture

The workflow consists of three primary webhook-triggered execution channels, one webhook-resumed wait state, and cross-channel table linkages:

```
[ POST /webhook/operations ]
          │
          ▼
   KPI & Anomaly Engine
          │
          ▼
   Ollama AI Analysis (qwen3:4b)
          │
          ▼
   Risk & Governance Classifier
          │
          ├── [High Risk / Consequential Action] ──► Wait (Webhook Resume) ──► Human Decision
          │                                                                           ├── Approved ──► Replenishment Pipeline
          │                                                                           └── Rejected ──► Immediate Response
          │
          └── [Low Risk / Auto Mode] ──────────────► Replenishment Check
                                                              ├── Shortage >= 5% ─────────────► Replenishment Pipeline
                                                              └── Monitoring Only ────────────► Log & Return

[ PATCH /webhook/replenishment-requests/status ] ──► Validate ──► Lookup ──► Update Status ──► Response

[ POST /webhook/operations_outcome ] ────────────► Validate ──► Match Case & Request ──► Evaluate Targets ──► Log Outcome & Close Request
```

### Key Architectural Characteristics
- **Synchronous vs Asynchronous Webhooks**:
  - Webhooks use `responseMode: "responseNode"`.
  - In `AUTO` execution mode, the response is delivered synchronously once data table writes finish.
  - In `HUMAN_APPROVAL` mode, n8n executes a `Wait` node configured with `resume: "webhook"`. The incoming HTTP connection is suspended until the resume webhook is triggered with `?approval=approved` or `?approval=rejected`.
- **Pure Pipeline Design**: The workflow exposes triggers for operational mutations (Analyze, Status Update, Outcome), but **does not expose GET query webhooks** for reading tables.

---

## 3. Mermaid Diagrams of Actual Execution Paths

### 3.1 Main Operations Decision Flow & Approval Paths

```mermaid
flowchart TD
    WH["POST /webhook/operations"] --> AddMeta["adding exe id & case id<br/>(Generates case_id: CASE-timestamp)"]
    AddMeta --> CalcKPI["code for kpi and calc.<br/>(order growth, processing time, 4 anomalies, riskCount)"]
    CalcKPI --> Ollama["HTTP Request for my ollama AI<br/>(qwen3:4b @ 127.0.0.1:11434)"]
    Ollama --> ParseAI["AI string to json obj<br/>(JSON.parse)"]
    ParseAI --> Gov["RIsk and human intervention analyzer<br/>(RegEx high-risk action detection + severity)"]
    Gov --> AuditAI["Create AI Audit Event"]
    AuditAI --> InsertAuditAI["Insert Audit Event for audit_log"]
    InsertAuditAI --> IfGov{"human approval required ??"}

    %% Human Approval Path
    IfGov -- True --> WaitNode["Wait Node<br/>(resume: webhook ID 1624172b...)"]
    WaitNode --> ApprReq["Approval request<br/>(reads query.approval)"]
    ApprReq --> IfAppr{"got approval ??"}
    IfAppr -- "REJECTED" --> RejNode["rejected so not executed"]
    RejNode --> RespWH["Respond to Webhook"]
    IfAppr -- "APPROVED" --> AuditAppr["Create Approval Audit Event"]
    AuditAppr --> InsAuditAppr["adding approval status for audit_log"]
    InsAuditAppr --> ApprExec["approved then now executed"]
    ApprExec --> PrepRep["Prepare Replenishment Request"]

    %% Auto Path
    IfGov -- False --> ClassifyAuto["classify code for 'if' node ahead<br/>(shortage >= 5% & not explicitly negated)"]
    ClassifyAuto --> IfReplen{"If (replenishment_required)"}
    IfReplen -- True --> PrepRep
    IfReplen -- False --> MonSchema["adding schema<br/>(status: MONITORING)"]
    MonSchema --> AuditMon["code for audit entry for non replenishment"]
    AuditMon --> InsAuditMon["Insert row (audit_log)"]
    InsAuditMon --> InsDecMon["add executions to database (operations_decisions)"]
    InsDecMon --> RespWH

    %% Replenishment Creation & Execution Sub-branch
    PrepRep --> CheckDup["If req already exists<br/>(lookup case_id in replenishment_requests)"]
    CheckDup --> ClassDup["Classify Duplicate Request"]
    ClassDup --> IfDup{"If_duplicate (duplicate_case == 0)"}
    IfDup -- "Duplicate (1)" --> PrepDupResp["Prepare Duplicate Response"]
    PrepDupResp --> RespWH
    IfDup -- "Unique (0)" --> InsRepReq["Insert Replenishment Request"]
    InsRepReq --> MockExec["Mock Replenishment Execution<br/>(supplier_order_id: PO-executionId)"]
    MockExec --> KeepOne["Keep One Execution Item"]
    KeepOne --> AuditExec["Create Execution Audit Event"]
    AuditExec --> InsAuditExec["Insert Execution Audit (audit_log)"]
    InsAuditExec --> UpdRepExec["Update Replenishment Request After Execution"]
    UpdRepExec --> FinExec["Finalize Approved Execution"]
    FinExec --> InsDecAppr["add executions to database (operations_decisions)"]
    InsDecAppr --> RespWH
```

### 3.2 Replenishment Status Lifecycle Flow

```mermaid
flowchart TD
    WH1["PATCH /webhook/replenishment-requests/status"] --> Val1["Validate Status Update<br/>(allowed: CREATED, IN_PROGRESS, ORDER_PLACED, RECEIVED, COMPLETED, CANCELLED, REJECTED)"]
    Val1 --> Val2["Validate Status type (redundant check)"]
    Val2 --> FindReq["Find Replenishment Request<br/>(Data Table Get by request_id)"]
    FindReq --> Found{"Request Found?<br/>(request_id notEmpty)"}
    Found -- True --> UpdReq["Update Replenishment Request<br/>(DataTable Update)"]
    UpdReq --> PrepResp["Prepare Status Response"]
    PrepResp --> RespWH1["Respond to Webhook1 (HTTP 200)"]
    Found -- False --> RespWH1
```

### 3.3 Operations Outcome Monitoring Flow

```mermaid
flowchart TD
    WH2["POST /webhook/operations_outcome"] --> PrepOut["Prepare Outcome Data<br/>(Validates request_id, case_id, before/after metrics)"]
    PrepOut --> IfInvInput{"if invalid input"}
    IfInvInput -- True --> PrepInvResp["Prepare Invalid response"]
    PrepInvResp --> Resp400["http 400 (bad request / invalid metric)"]

    IfInvInput -- False --> LookupRep["Lookup Replenishment Request<br/>(matches request_id & case_id)"]
    LookupRep --> LookupDec["Lookup Operations Decision<br/>(matches case_id)"]
    LookupDec --> ValRef["Validate Request Reference<br/>(REQUEST_NOT_FOUND, REFERENCE_MISMATCH, CASE_NOT_FOUND)"]
    ValRef --> IfInvRef{"IF Invalid Reference?"}
    IfInvRef -- True --> ErrRefResp["Error response for invalid req/case-id"]
    ErrRefResp --> RespDynamic["http 404/409 (invalid input)"]

    IfInvRef -- False --> EvalOut["Evaluate Outcome<br/>(Targets: shortage<=5%, proc_time<=6, complaints<=10%)"]
    EvalOut --> AuditOut["Outcome Audit Event"]
    AuditOut --> InsAuditOut["adding execution success to audit_log"]
    InsAuditOut --> InsOutcome["Insert Outcome Record to operations_outcomes"]
    InsOutcome --> PrepClosure["Prepare Request Closure<br/>(SUCCESS/PARTIAL -> COMPLETED, NO_IMPROVEMENT -> REJECTED)"]
    PrepClosure --> UpdRepOut["Update Replenishment Request1"]
    UpdRepOut --> Resp200["http 200 (ok)"]
```

---

## 4. Webhook Inventory and Exact API Contracts

### Webhook 1: Main Operations Decision Engine
- **Node ID**: `28dbc50f-376d-4098-8ae8-827ec4e283f0`
- **Method**: `POST`
- **Path**: `operations` (Default n8n full path: `http://localhost:5678/webhook/operations` or `http://localhost:5678/webhook-test/operations`)
- **Authentication**: None configured (`options: {}`)
- **Response Mode**: `responseNode`

#### Request Payload
Expected by `code for kpi and calc.` via `$json.body`:
```json
{
  "orders_today": 1200,
  "orders_yesterday": 1000,
  "avg_processing_time": 45,
  "normal_processing_time": 30,
  "inventory_shortage_percent": 14.5,
  "staff_availability_percent": 82.0,
  "customer_complaints_change_percent": 18.0
}
```

#### Field Specifications & Data Types
| Field Name | Type | Description | Required? |
|---|---|---|---|
| `orders_today` | `number` | Count of orders processed today | Required for `orderGrowthPercent` |
| `orders_yesterday` | `number` | Baseline order count from yesterday | Required (divisor in formula) |
| `avg_processing_time` | `number` | Observed average cycle/processing time | Required for `processingTimeIncreasePercent` |
| `normal_processing_time` | `number` | Expected standard cycle time | Required (divisor in formula) |
| `inventory_shortage_percent` | `number` | Out-of-stock / shortage rate (0–100) | Required for anomaly & replenishment check |
| `staff_availability_percent` | `number` | Staff on shift vs planned (0–100) | Required for anomaly detection |
| `customer_complaints_change_percent`| `number`| Percent change in complaint volume | Required for anomaly detection |

#### Successful Response Structure (Auto Execution / Approved Execution)
Produced by `Finalize Approved Execution` or `adding schema` and output via `Respond to Webhook`:
```json
{
  "case_id": "CASE-1730282400000",
  "execution_id": "1429",
  "workflow_id": "w8SlKs3vqN6A4SpL",
  "bottleneck": "Inventory shortage and high pick-pack processing time",
  "severity": "High",
  "root_cause": "Supplier delay for Grade 46 hydraulic components",
  "business_impact": "Order fulfillment backlog increasing by 22%",
  "recommended_action": "Order replacement hydraulic stock immediately",
  "confidence": 92.5,
  "risk_level": "HIGH",
  "action_risk": "High",
  "approval_status": "APPROVED",
  "execution_status": "ACTION_CREATED",
  "action_type": "REPLENISHMENT_REQUEST",
  "action_id": "REQ-1429",
  "action_status": "ORDER_PLACED",
  "executed_at": "2026-10-30T06:00:00.000Z",
  "created_at": "2026-10-30T06:00:00.000Z",
  "updated_at": "2026-10-30T06:00:00.000Z"
}
```

#### Duplicate Case Response Structure
Produced by `Prepare Duplicate Response`:
```json
{
  "success": false,
  "duplicate": true,
  "error_code": "DUPLICATE_CASE",
  "message": "A replenishment request already exists for this case. No new request was created.",
  "case_id": "CASE-1730282400000",
  "existing_request_id": "REQ-1429",
  "request_status": "ORDER_PLACED",
  "checked_at": "2026-10-30T06:00:00.000Z"
}
```

#### Rejection Response Structure
Produced by `rejected so not executed`:
```json
{
  "bottleneck": "...",
  "severity": "...",
  "root_cause": "...",
  "business_impact": "...",
  "recommended_action": "...",
  "confidence": 85,
  "governance": {
    "risk_level": "HIGH",
    "action_risk": "High",
    "execution_mode": "HUMAN_APPROVAL",
    "human_approval_required": true
  },
  "execution": {
    "status": "REJECTED",
    "action": "...",
    "rejected_at": "2026-10-30T06:00:00.000Z"
  }
}
```

---

### Webhook 2: Wait Node Approval Callback
- **Node ID**: `93c793b2-fcc7-4b38-b296-caa658ddb0f0`
- **Method**: `GET` (or `POST`)
- **Path**: Webhook ID `1624172b-7768-4e91-b31c-1cde2615a0ec`  
  (URL format: `http://localhost:5678/webhook-waiting/1624172b-7768-4e91-b31c-1cde2615a0ec?approval=approved`)
- **Query Parameters**:
  - `approval`: `"approved"` to execute, anything else (e.g. `"rejected"`) to cancel.

---

### Webhook 3: Replenishment Request Status Manager
- **Node ID**: `d89e0b01-29aa-4af7-8f3e-2e9b473e2d6b`
- **Method**: `PATCH`
- **Path**: `replenishment-requests/status` (`http://localhost:5678/webhook/replenishment-requests/status`)
- **Authentication**: None configured
- **Response Mode**: `responseNode`

#### Request Payload
```json
{
  "request_id": "REQ-1429",
  "request_status": "RECEIVED",
  "update_reason": "Inventory shipment delivered to Dock 4"
}
```
- **Allowed `request_status` values**: `"CREATED"`, `"IN_PROGRESS"`, `"ORDER_PLACED"`, `"RECEIVED"`, `"COMPLETED"`, `"CANCELLED"`, `"REJECTED"`.

#### Response Structure (HTTP 200)
```json
{
  "success": true,
  "request_id": "REQ-1429",
  "request_status": "RECEIVED",
  "updated_at": "2026-10-30T06:15:00.000Z",
  "message": "Replenishment request status updated successfully"
}
```

---

### Webhook 4: Operational Outcome Monitoring
- **Node ID**: `c8d66cda-697c-438f-9551-f08705cc3282`
- **Method**: `POST`
- **Path**: `operations_outcome` (`http://localhost:5678/webhook/operations_outcome`)
- **Authentication**: None configured
- **Response Mode**: `responseNode`

#### Request Payload
```json
{
  "request_id": "REQ-1429",
  "case_id": "CASE-1730282400000",
  "before_metrics": {
    "shortage_percent": 14.5,
    "processing_time": 45.0,
    "complaints_change_percent": 18.0
  },
  "after_metrics": {
    "shortage_percent": 3.2,
    "processing_time": 5.8,
    "complaints_change_percent": 8.0
  }
}
```

#### Response Structure: Success (HTTP 200)
```json
{
  "request_id": "REQ-1429",
  "request_status": "COMPLETED",
  "update_reason": "Replenishment action successfully improved the operational metrics",
  "updated_at": "2026-10-30T06:30:00.000Z",
  "outcome": "SUCCESS"
}
```

#### Response Structure: Bad Request / Invalid Metric (HTTP 400)
```json
{
  "success": false,
  "error_code": "INVALID_METRICS",
  "message": "before_metrics.shortage_percent must be a valid number.",
  "case_id": "CASE-1730282400000",
  "request_id": "REQ-1429",
  "validation_errors": ["Metric cannot be negative: before_metrics.shortage_percent"],
  "timestamp": "2026-10-30T06:30:00.000Z"
}
```

#### Response Structure: Invalid Reference (HTTP 404 / 409)
```json
{
  "success": false,
  "error_code": "REQUEST_NOT_FOUND",
  "message": "The specified replenishment request was not found.",
  "request_id": "REQ-9999",
  "case_id": "CASE-1730282400000",
  "http_status": 404,
  "timestamp": "2026-10-30T06:30:00.000Z"
}
```

---

## 5. Data Table Schemas and Relationships

The workflow utilizes 4 n8n Data Tables. Below are the verified columns and data types derived from the DataTable insert/update/create parameters:

### Table 1: `operations_decisions`
- **n8n Table ID**: `A7FbIqNQIwiifI2w`
- **Creation Node ID**: `c138289f-e0b5-4d13-a693-3fd57d261b1c`
- **Write Nodes**: `add executions to database` (`28347566-427c-4ff9-9980-afc950af94f8`)
- **Lookup Node**: `Lookup Operations Decision` (`498e5cdf-6912-4751-b697-4ebd69088cea`)

| Column Name in n8n | Data Type | Description | Source Node / Mapping |
|---|---|---|---|
| `case_id` | `string` | Primary business case identifier | `CASE-${timestamp}` |
| `Execution_id` | `string` | n8n execution ID | `$execution.id` |
| `Bottleneck` | `string` | Bottleneck identified by Ollama | AI `bottleneck` |
| `severity` | `string` | AI severity level | `"Low"`, `"Medium"`, `"High"`, `"Critical"` |
| `Root_cause` | `string` | Root cause diagnosed by Ollama | AI `root_cause` |
| `Business_impact` | `string` | Expected impact | AI `business_impact` |
| `recommended_action` | `string` | Action recommended | AI `recommended_action` |
| `Confidence` | `number` | Confidence score (0–100) | AI `confidence` |
| `risk_level` | `string` | Governance risk level | `"LOW"`, `"MEDIUM"`, `"HIGH"`, `"CRITICAL"` |
| `action_risk` | `string` | Action consequence risk | `"Low"` or `"High"` |
| `Approval_status` | `string` | Approval state | `"APPROVED"`, `"NOT_REQUIRED"`, `"REJECTED"` |
| `Execution_statud` | `string` | Execution state (Note typo in n8n column name) | `"ACTION_CREATED"`, `"EXECUTED"`, `"MONITORING"` |
| `executed_at` | `dateTime` | Execution timestamp | ISO string or `null` |
| `action_id` | `string` | Associated action reference | `request_id` (e.g. `"REQ-1429"`) |
| `action_type` | `string` | Type of executed action | `"REPLENISHMENT_REQUEST"` |
| `action_status` | `string` | Action status | `"ORDER_PLACED"`, `"PENDING"`, `"NOT_REQUIRED"` |

---

### Table 2: `replenishment_requests`
- **n8n Table ID**: `I0IRp7rRoPOkKZZj`
- **Creation Node ID**: `b52d6b3d-6f3a-41b2-893e-520fb8fda6f4`
- **Insert Node**: `Insert Replenishment Request` (`a0779bfb-ed56-4027-9972-7fe2f7765134`)
- **Update Nodes**:
  - `Update Replenishment Request` (`9217a369-8102-4504-afb1-53e048bc3d16`)
  - `Update Replenishment Request After Execution` (`af0dc655-e7b2-457b-a8db-f9ce1e3a944d`)
  - `Update Replenishment Request1` (`727f8efd-9a95-453b-bfbd-eea5c8cbb629`)

| Column Name | Data Type | Description |
|---|---|---|
| `request_id` | `string` (Primary Key) | Formatted as `REQ-${$execution.id}` |
| `case_id` | `string` (Foreign Key) | References `operations_decisions.case_id` |
| `bottleneck` | `string` | Copied from AI decision |
| `shortage_percent` | `number` | Stock shortage level percentage |
| `recommended_action` | `string` | Copied from AI decision |
| `priority` | `string` | `"Normal"`, `"High"`, or `"Urgent"` |
| `approval_status` | `string` | `"APPROVED"` |
| `request_status` | `string` | `"CREATED"`, `"IN_PROGRESS"`, `"ORDER_PLACED"`, `"RECEIVED"`, `"COMPLETED"`, `"CANCELLED"`, `"REJECTED"` |
| `created_at` | `string` | ISO timestamp |
| `updated_at` | `string` | ISO timestamp |
| `update_reason` | `string` | Audit explanation of latest transition |

---

### Table 3: `operations_outcomes`
- **n8n Table ID**: `x1NbwAuVVQ1vlqkR`
- **Creation Node ID**: `f754648a-5ab9-481c-91b2-29b8c601508d`
- **Insert Node**: `Insert Outcome Record to operatioms outcome` (`112efdaa-b8f7-40b8-b5e4-36b53124127f`)

| Column Name | Data Type | Description |
|---|---|---|
| `request_id` | `string` | References `replenishment_requests.request_id` |
| `case_id` | `string` | References `operations_decisions.case_id` |
| `shortage_before` | `number` | Initial inventory shortage % |
| `shortage_after` | `number` | Measured inventory shortage % after execution |
| `processing_time_before` | `number` | Initial cycle time |
| `processing_time_after` | `number` | Post-intervention cycle time |
| `complaints_before` | `number` | Initial complaint variance % |
| `complaints_after` | `number` | Post-intervention complaint variance % |
| `shortage_improvement` | `number` | `shortage_before - shortage_after` |
| `processing_time_improvement` | `number` | `processing_time_before - processing_time_after` |
| `complaint_improvement` | `number` | `complaints_before - complaints_after` |
| `outcome` | `string` | `"SUCCESS"`, `"PARTIAL_SUCCESS"`, `"MIXED_RESULTS"`, `"REGRESSION"`, `"NO_IMPROVEMENT"` |
| `outcome_quality` | `string` | Target benchmark: `"SUCCESS"`, `"PARTIAL_SUCCESS"`, `"FAILED"`, `"REGRESSION"` |
| `successful_metrics` | `number` | Count of metrics meeting target (0–3) |
| `total_metrics` | `number` | Constant value `3` |
| `evaluated_at` | `string` | ISO timestamp |

---

### Table 4: `audit_log`
- **n8n Table ID**: `NTgBB7BJVDIL4dP5`
- **Creation Node ID**: `ef29bfb3-8420-49ad-9fa0-c21c88b00d47`
- **Insert Nodes**:
  - `Insert Audit Event for audit_log` (AI Decision)
  - `adding approval status for audit_log` (Human Approval)
  - `Insert Execution Audit` (Replenishment Execution)
  - `Insert row` (Monitoring Only / Auto)
  - `adding execution success to audit_log` (Outcome Evaluated)

| Column Name | Data Type | Description |
|---|---|---|
| `audit_id` | `string` (Primary Key) | `AUD-${executionId}-${Date.now()}` or `AUD-MON-...` |
| `case_id` | `string` | Links event to the originating decision case |
| `execution_id` | `string` | n8n execution ID |
| `event_type` | `string` | `"AI_DECISION"`, `"APPROVAL"`, `"EXECUTION"`, `"MONITORING"`, `"OUTCOME"` |
| `event_status` | `string` | `"SUCCESS"`, `"APPROVED"`, `"RECORDED"`, or outcome quality |
| `description` | `string` | Detailed contextual log message |
| `timestamp` | `string` | ISO timestamp |

---

## 6. KPI and Anomaly Calculation Logic

Calculated in node `code for kpi and calc.` (`eb49ee27-6bea-4ac6-a067-6b803ea93c39`):

### 6.1 Mathematical KPI Formulas
1. **Order Growth Rate**:
   $$\text{orderGrowthPercent} = \frac{\text{orders\_today} - \text{orders\_yesterday}}{\text{orders\_yesterday}} \times 100$$
2. **Processing Time Inflation**:
   $$\text{processingTimeIncreasePercent} = \frac{\text{avg\_processing\_time} - \text{normal\_processing\_time}}{\text{normal\_processing\_time}} \times 100$$

### 6.2 Anomaly Threshold Rules
- **Processing Time Anomaly**: `processingTimeIncreasePercent > 20%`
- **Customer Complaint Anomaly**: `customer_complaints_change_percent > 15%`
- **Inventory Shortage Risk**: `inventory_shortage_percent > 10%`
- **Staffing Availability Risk**: `staff_availability_percent < 85%`

### 6.3 Baseline Operational Severity Classification
- Evaluates total anomalies: $\text{riskCount} = \sum [\text{anomalies}]$
- If $\text{riskCount} \ge 3 \implies \text{severity} = \mathbf{"High"}$
- Else if $\text{riskCount} \ge 1 \implies \text{severity} = \mathbf{"Medium"}$
- Else $\implies \text{severity} = \mathbf{"Low"}$

---

## 7. AI Analysis and Response Structure

### Ollama Configuration
- **Host**: `http://127.0.0.1:11434/api/chat`
- **Model**: `qwen3:4b`
- **Parameters**: `stream: false`, `think: false`
- **System Prompt**:
  > *"You are an operations decision engine. Analyze the provided business metrics and identify the most likely operational bottleneck. Return ONLY valid JSON. Do not repeat the input data. Do not add explanations outside the JSON."*
- **User Prompt**: Passes `raw_metrics`, `calculated_kpis`, `anomalies`, and `decision_context`.
- **Enforced JSON Schema (`format`)**:
  - `bottleneck` (`string`)
  - `severity` (`string`, enum: `["Low", "Medium", "High", "Critical"]`)
  - `root_cause` (`string`)
  - `business_impact` (`string`)
  - `recommended_action` (`string`)
  - `confidence` (`number`)

---

## 8. Governance and Human Approval Logic

Handled in `RIsk and human intervention analyzer` (`71ec7f4c-1f34-4e85-9181-5e990eecf9fb`):

### 8.1 Action Risk Evaluation
The engine normalizes `recommended_action` to lower-case and evaluates the regular expression:
```regex
/\bpurchase\b|\bbuy\b|\border\b|\bcancel\b|\brefund\b|\breallocate staff\b|\bterminate\b|\bchange price\b|\bincrease price\b|\bdecrease price\b|\bapprove payment\b/
```
- If matched $\implies \mathbf{actionRisk = "High"}$
- Else $\implies \mathbf{actionRisk = "Low"}$

### 8.2 Execution Mode Decision
- $\mathbf{humanApprovalRequired}$ evaluates to `true` if:
  1. AI `severity` is `"HIGH"` or `"CRITICAL"`
  2. **OR** `actionRisk` is `"High"`
- When `humanApprovalRequired` is `true`:
  - `executionMode` = `"HUMAN_APPROVAL"`
  - Workflow diverts to `Wait` node.
- When `false`:
  - `executionMode` = `"AUTO"`
  - Automatically assesses replenishment criteria.

---

## 9. Replenishment Lifecycle

### 9.1 Automatic Replenishment Trigger (`classify code for "if" node ahead`)
When `executionMode === "AUTO"`, the system evaluates:
```javascript
const shortageThreshold = 5;
const explicitlyNoReplenishment = /\b(do not|don't|never|avoid|no need to)\b.{0,40}\b(replenish|restock|purchase|buy|order)\b/.test(action);

const replenishmentRequired = shortagePercent >= shortageThreshold && !explicitlyNoReplenishment;
```

### 9.2 Status Transitions Supported by Backend
```
[CREATED] ──► [ORDER_PLACED] ──► [IN_PROGRESS] ──► [RECEIVED] ──► [COMPLETED]
     │                                                                   ▲
     └─────────────────────────► [CANCELLED] / [REJECTED] ───────────────┘
```
1. `CREATED`: Generated by `Prepare Replenishment Request`.
2. `ORDER_PLACED`: Updated after `Mock Replenishment Execution` generates `PO-${executionId}`.
3. `IN_PROGRESS` / `RECEIVED`: Transitioned via PATCH webhook `/webhook/replenishment-requests/status`.
4. `COMPLETED` / `REJECTED`: Set automatically during Outcome Monitoring evaluation.

### 9.3 Duplicate Prevention Mechanism
`If req already exists` checks `replenishment_requests` for matching `case_id`. If `duplicate_case == 1`, creation is halted, and a structured `DUPLICATE_CASE` response is returned.

---

## 10. Outcome Monitoring Lifecycle

The outcome workflow assesses whether operational actions resolved the underlying problem:

### Predefined Business Targets
- $\text{Shortage Percent} \le \mathbf{5\%}$
- $\text{Processing Time} \le \mathbf{6.0\text{ min}}$
- $\text{Complaints Change Percent} \le \mathbf{10\%}$

### Evaluation Criteria
1. **Improvement Metrics**:
   $$\text{metric\_improvement} = \text{before\_metric} - \text{after\_metric}$$
2. **Trend Assessment (`trend_outcome`)**:
   - `SUCCESS`: All 3 metrics improved ($>0$).
   - `PARTIAL_SUCCESS`: Some improved, none worsened.
   - `MIXED_RESULTS`: Some improved, some worsened ($<0$).
   - `REGRESSION`: Any metric worsened.
   - `NO_IMPROVEMENT`: No improvement detected.
3. **Target Assessment (`outcome_quality`)**:
   - `SUCCESS`: All 3 metrics met targets.
   - `PARTIAL_SUCCESS`: At least 1 metric met target.
   - `FAILED`: Zero metrics met targets.
   - `REGRESSION`: Any metric regressed.

---

## 11. Audit Logging Architecture

Every critical operational event is recorded to the `audit_log` table:

| Event Type | Event Status | Trigger / Generating Node | Logged Context |
|---|---|---|---|
| `AI_DECISION` | `SUCCESS` | `Create AI Audit Event` | Bottleneck, severity, recommended action |
| `APPROVAL` | `APPROVED` | `Create Approval Audit Event` | Human approval of recommended action |
| `EXECUTION` | `SUCCESS` / `FAILED` | `Create Execution Audit Event` | PO generation message (`PO-executionId`) |
| `MONITORING`| `RECORDED` | `code for audit entry...` | Auto-monitoring case classification |
| `OUTCOME` | Evaluated Quality | `Outcome Audit Event` | Trend, targets met, score (e.g. 3/3 metrics) |

---

## 12. Frontend-Backend Field Mapping & Mismatch Analysis

### The Primary Domain Mismatch
The current frontend `AnalyzeOperation.tsx` form was designed around a **generic maintenance incident** paradigm (Title, Category dropdown, Free text description, Priority radio buttons). However, the n8n backend is an **automated Warehouse & Inventory Operations Intelligence Engine** expecting exact numerical metrics.

### Detailed Field Comparison

| Frontend Form Field (`src/types/index.ts`) | Backend Requirement (`code for kpi and calc.`) | Status / Resolution |
|---|---|---|
| `operationTitle` (`string`) | *Not consumed by backend* | Retain as optional context label in UI |
| `operationType` (`string`) | *Hardcoded to Warehouse/Inventory* | Pre-fill as "Warehouse & Fulfillment" |
| `description` (`string`) | *Not consumed by backend* | Retain as optional notes |
| `priority` (`'low'\|'medium'\|'high'\|'critical'`) | *Overwritten by backend severity* | Remove or make read-only preview |
| *Missing in Frontend* | `orders_today` (`number`) | **Must Add Input** (Warehouse metric) |
| *Missing in Frontend* | `orders_yesterday` (`number`) | **Must Add Input** (Baseline order volume) |
| *Missing in Frontend* | `avg_processing_time` (`number`) | **Must Add Input** (Current processing time) |
| *Missing in Frontend* | `normal_processing_time` (`number`) | **Must Add Input** (Benchmark target time) |
| *Missing in Frontend* | `inventory_shortage_percent` (`number`)| **Must Add Input** (Shortage %: 0–100) |
| *Missing in Frontend* | `staff_availability_percent` (`number`)| **Must Add Input** (Staff availability %: 0–100)|
| *Missing in Frontend* | `customer_complaints_change_percent` (`number`)| **Must Add Input** (Complaints variance %)|

### Result Object Mapping
The current `AnalysisResult` interface in the frontend expects a single `summary` string and a generic `recommendations[]` array. The backend returns rich, structured operational fields that must be preserved:

```typescript
// Proposed Real Backend Result Adapter Interface
export interface RealAnalysisResult {
  case_id: string;
  execution_id: string;
  bottleneck: string;          // Rich backend field
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  root_cause: string;          // Rich backend field
  business_impact: string;     // Rich backend field
  recommended_action: string;
  confidence: number;
  risk_level: string;
  action_risk: string;
  approval_status: string;
  execution_status: string;
  action_id?: string;
  action_type?: string;
  action_status?: string;
  executed_at?: string;
  created_at: string;
  updated_at: string;
}
```

---

## 13. Identified Backend Inconsistencies, Bugs, and Weaknesses

During the line-by-line inspection of `Backend OPSPILOT.json`, the following genuine defects were detected in the n8n workflow:

### 1. `IF Invalid Reference?` Evaluates Wrong Property (Critical Bug)
- **Node**: `IF Invalid Reference?` (`a4efc07d-d6cc-4d43-9ade-0eab2e6d654d`)
- **Inspection**:
  The condition reads:
  ```json
  "leftValue": "={{ $json.invalid_input }}"
  ```
  However, the predecessor node `Validate Request Reference` produces `invalid_reference: true/false`. It does **not** set `invalid_input`.
- **Impact**: When a request ID or case ID is invalid, the IF condition evaluates `invalid_input` (which is `false`), taking the FALSE branch and attempting to evaluate an invalid record instead of returning HTTP 404!

### 2. Request Status Corrupted in `Update Replenishment Request After Execution`
- **Node**: `Update Replenishment Request After Execution` (`af0dc655-e7b2-457b-a8db-f9ce1e3a944d`)
- **Inspection**:
  ```json
  "request_status": "={{ $('Mock Replenishment Execution').item.json.approval_status }}"
  ```
- **Impact**: Node `Mock Replenishment Execution` sets `request_status = "ORDER_PLACED"` and `approval_status = "APPROVED"`. The database update expression incorrectly writes `approval_status` ("APPROVED") into the `request_status` column, overwriting `"ORDER_PLACED"`.

### 3. Missing 404 on Unmatched Request in Replenishment Status Manager
- **Node**: `Request Found?` (`ca65f8ba-27dd-47c8-89af-36bfc0f59eb7`)
- **Impact**: If `request_id` is not found, the False branch routes directly to `Respond to Webhook1`, returning HTTP 200 with the unprocessed payload rather than an HTTP 404 error response.

### 4. Timestamp Stagnation in Status Update
- **Node**: `Update Replenishment Request` (`9217a369-8102-4504-afb1-53e048bc3d16`)
- **Inspection**:
  ```json
  "updated_at": "={{ $('Find Replenishment Request').item.json.updated_at }}"
  ```
- **Impact**: Updates the record with the *previous* timestamp fetched by `Find Replenishment Request`, preventing `updated_at` from advancing.

### 5. Absence of Read/Query Endpoints
- **Impact**: The backend contains comprehensive Data Tables (`operations_decisions`, `replenishment_requests`, `operations_outcomes`, `audit_log`), but provides **no HTTP GET webhooks to query them**. The frontend cannot display live tables without adding query endpoints or an adapter layer.

---

## 14. Recommended Integration & Security Architecture

### 14.1 Communication Topology
```
[React Browser App] (Port 5173)
        │
        ├── Development Mode: Vite Dev Proxy (/api/* ──► http://localhost:5678/webhook/*)
        │
        └── Production Mode: Netlify Function / API Gateway (Proxy with secret headers)
                  │
                  ▼
          [n8n Webhook Engine] (Port 5678)
                  │
                  ├── Ollama (Port 11434)
                  └── n8n Data Tables
```

### 14.2 Vite Dev Proxy Configuration
To avoid browser CORS blocks during local development, configure Vite:
```typescript
// vite.config.ts addition
server: {
  proxy: {
    '/api/n8n': {
      target: 'http://localhost:5678',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api\/n8n/, '/webhook')
    }
  }
}
```

### 14.3 Security & Secret Isolation
- Frontend `.env` only exposes public routing keys (e.g., `VITE_API_PROXY_URL=/api/n8n`).
- n8n instance credentials, webhook keys, or private bearer tokens are **never** stored in `VITE_` variables.

---

## 15. Phased Implementation Roadmap

### Milestone 2A: Architecture Understanding & Contract Verification (CURRENT PHASE)
- Inspect consolidated workflow JSON.
- Document exact execution branches, formulas, schemas, and bugs.
- Define frontend adaptation strategy.

### Milestone 2B: Analyze Operation — Warehouse Intelligence Adapter
- Adapt `AnalyzeOperation.tsx` form to collect warehouse operational metrics (`orders_today`, `avg_processing_time`, `inventory_shortage_percent`, etc.).
- Build `src/services/api/operationsApi.ts` calling `/webhook/operations`.
- Update results panel to render bottleneck, root cause, business impact, and governance approval requirements.
- Retain demo data fallback toggle.

### Milestone 2C: Read Endpoints & Decisions/Approvals Integration
- Add lightweight query webhooks or workflow nodes to expose read access to `operations_decisions`.
- Wire `DecisionsApprovals.tsx` to live decision records.
- Implement approval trigger via the resume webhook (`/webhook-waiting/...`).

### Milestone 2D: Replenishment Management Integration
- Add read webhook for `replenishment_requests`.
- Wire status update calls (`PATCH /webhook/replenishment-requests/status`) to table action buttons.

### Milestone 2E: Outcome Monitoring & Audit Trail
- Wire `OutcomeMonitoring.tsx` submission form to `POST /webhook/operations_outcome`.
- Add read webhook for `audit_log` and `operations_outcomes`.

### Milestone 2F: Executive Overview Integration
- Calculate dashboard KPIs directly from real operations and outcome tables.

---

## 17. Live Implementation & Stabilization Log (Milestones 2B–2F)

All planned Milestone 2B–2F integrations and identified backend bugs have been implemented and verified against the live local stack (`n8n` + `Ollama qwen3:4b` + `read-server.cjs` + Vite proxy):

1. **Workflow Stabilization (`Backend OPSPILOT.json`, expanded 72 → 79 nodes):**
   - `IF Invalid Reference?` updated to check `$json.invalid_reference` (HTTP 404/409 verified with valid metric payloads).
   - `Update Replenishment Request After Execution` fixed to map `request_status` (`ORDER_PLACED` verified in DB).
   - `Update Replenishment Request` fixed to persist `updated_at` from `$('Validate Status Update').item.json.updated_at`.
   - `Find Replenishment Request` configured with `alwaysOutputData: true` and `Respond to Webhook1` given `responseBody: "={{ $json }}"`, routing missing requests to `Prepare Not Found Response` → `Respond 404 (Request Not Found)` and returning full JSON on valid updates.
   - Human-approval `Wait` branch upgraded with `Prepare Awaiting Approval` → `Insert Awaiting Decision` → `Respond Awaiting Approval` (`HTTP 202` + persisted signed `resume_url`), `add executions to database` converted to `upsert` on `case_id`, and rejection branch wired to `Insert Rejection Audit` → `Update Rejected Decision`.
2. **Local Read Bridge (`backend-reference/read-server.cjs`, port `3002`):**
   - Exposes read-only `GET /decisions`, `/replenishment-requests`, `/outcomes`, `/audit-log`, and `/health` from n8n's SQLite Data Tables via Vite proxy `/api/data`.
   - Extracts signed `resume_url` for `AWAITING_APPROVAL` rows and normalizes `Execution_status` from the backend `Execution_statud` column.
3. **Frontend Completion (`src/services/api/*`, `src/pages/*`):**
   - All 7 pages (`ExecutiveOverview`, `AnalyzeOperation`, `DecisionsApprovals`, `ReplenishmentRequests`, `OutcomeMonitoring`, `AuditTrail`, `Settings`) are connected to the live backend with automatic demo fallback when `VITE_USE_DEMO_DATA=true` or offline.

