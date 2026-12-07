// Auto-extracted from backend-reference/Backend OPSPILOT.json
export interface N8nWorkflowNode {
  id: string
  name: string
  type: string
  x: number
  y: number
  note?: string
  stickyColor?: string
  width?: number
  height?: number
  webhookPath?: string
  method?: string
  url?: string
}

export interface N8nWorkflowEdge {
  from: string
  to: string
  branch: number
}

export const N8N_WORKFLOW_NODES: N8nWorkflowNode[] = [
  {
    "id": "28dbc50f-376d-4098-8ae8-827ec4e283f0",
    "name": "Webhook",
    "type": "webhook",
    "x": 0,
    "y": -432,
    "webhookPath": "operations",
    "method": "POST"
  },
  {
    "id": "987078a1-c8a6-4cc3-b0b3-f793a6b55425",
    "name": "Respond to Webhook",
    "type": "respondToWebhook",
    "x": 6464,
    "y": -576
  },
  {
    "id": "93c793b2-fcc7-4b38-b296-caa658ddb0f0",
    "name": "Wait",
    "type": "wait",
    "x": 2090,
    "y": -704
  },
  {
    "id": "19182e70-7987-47ba-b131-9a7f71b548e0",
    "name": "HTTP Request for my ollama AI",
    "type": "httpRequest",
    "x": 672,
    "y": -432,
    "url": "http://127.0.0.1:11434/api/chat"
  },
  {
    "id": "eb49ee27-6bea-4ac6-a067-6b803ea93c39",
    "name": "code for kpi and calc.",
    "type": "code",
    "x": 448,
    "y": -432
  },
  {
    "id": "02f7f7cd-c7e7-436b-80d1-8144d16e04c2",
    "name": "AI string to json obj ",
    "type": "code",
    "x": 896,
    "y": -432
  },
  {
    "id": "05a6cdeb-b396-4ce1-8e5a-244807b221f8",
    "name": "Approval request ",
    "type": "code",
    "x": 2290,
    "y": -704
  },
  {
    "id": "ec133eb0-456f-4891-8df0-5bc8c29a663e",
    "name": "got approval ??",
    "type": "if",
    "x": 2500,
    "y": -704
  },
  {
    "id": "2a24b574-7bf2-4d30-9301-d212e8813242",
    "name": "approved then now executed",
    "type": "code",
    "x": 3168,
    "y": -720
  },
  {
    "id": "48b7b912-c201-467c-94b1-5ccbcfb967f3",
    "name": "rejected so not executed",
    "type": "code",
    "x": 2720,
    "y": -560
  },
  {
    "id": "28347566-427c-4ff9-9980-afc950af94f8",
    "name": "add executions to database",
    "type": "dataTable",
    "x": 6064,
    "y": -416
  },
  {
    "id": "bb707f23-ad49-4387-949d-e76e8650ecbe",
    "name": "Sticky Note",
    "type": "stickyNote",
    "x": 16,
    "y": -528,
    "note": "## data layer part one done",
    "stickyColor": "#9C8B4F",
    "height": 80
  },
  {
    "id": "2c9d191a-76f7-46e7-8248-5f48a15cbeac",
    "name": "human approval required ??",
    "type": "if",
    "x": 1840,
    "y": -432
  },
  {
    "id": "71ec7f4c-1f34-4e85-9181-5e990eecf9fb",
    "name": "RIsk and human intervention analyzer",
    "type": "code",
    "x": 1120,
    "y": -432
  },
  {
    "id": "f11caea7-61e4-4fe2-b371-7c7c552ba25b",
    "name": "adding schema",
    "type": "code",
    "x": 3456,
    "y": -400
  },
  {
    "id": "46bea093-3a43-4ed7-93fd-eabfcd876d04",
    "name": "adding exe id & case id",
    "type": "code",
    "x": 224,
    "y": -432
  },
  {
    "id": "b52d6b3d-6f3a-41b2-893e-520fb8fda6f4",
    "name": "replenishment_requests",
    "type": "dataTable",
    "x": 688,
    "y": -816
  },
  {
    "id": "c38471cc-d45a-4e85-9f90-b954122baec0",
    "name": "Prepare Replenishment Request",
    "type": "code",
    "x": 3440,
    "y": -720
  },
  {
    "id": "a0779bfb-ed56-4027-9972-7fe2f7765134",
    "name": "Insert Replenishment Request",
    "type": "dataTable",
    "x": 4320,
    "y": -816
  },
  {
    "id": "d89e0b01-29aa-4af7-8f3e-2e9b473e2d6b",
    "name": "Webhook1",
    "type": "webhook",
    "x": -16,
    "y": 0,
    "webhookPath": "replenishment-requests/status",
    "method": "PATCH"
  },
  {
    "id": "bde81215-530b-4ac3-8cd4-585766858985",
    "name": "Validate Status Update",
    "type": "code",
    "x": 208,
    "y": 0
  },
  {
    "id": "ca65f8ba-27dd-47c8-89af-36bfc0f59eb7",
    "name": "Request Found?",
    "type": "if",
    "x": 880,
    "y": 0
  },
  {
    "id": "f3e50290-f38b-41b2-8dd0-2ed851462b3e",
    "name": "Sticky Note1",
    "type": "stickyNote",
    "x": 0,
    "y": -128,
    "note": "## Replenishment Request Status Manager (managing life cycle of requests.)",
    "stickyColor": "#AD7F98",
    "width": 400,
    "height": 80
  },
  {
    "id": "59b54177-19a7-4132-bfde-5be9521c2e46",
    "name": "Find Replenishment Request",
    "type": "dataTable",
    "x": 656,
    "y": 0
  },
  {
    "id": "9217a369-8102-4504-afb1-53e048bc3d16",
    "name": "Update Replenishment Request",
    "type": "dataTable",
    "x": 1104,
    "y": -96
  },
  {
    "id": "6084e9dc-bf82-4291-ad36-e79f15ab9667",
    "name": "Prepare Status Response",
    "type": "code",
    "x": 1328,
    "y": -96
  },
  {
    "id": "fbc1b579-7f9d-45f0-a078-a2a663f972b3",
    "name": "Respond to Webhook1",
    "type": "respondToWebhook",
    "x": 1600,
    "y": 16
  },
  {
    "id": "69fe8ca3-c274-4331-a2ca-e63e403e70ba",
    "name": "Finalize Approved Execution",
    "type": "code",
    "x": 5776,
    "y": -816
  },
  {
    "id": "54d391f9-b541-488f-983c-720afbe2a01d",
    "name": "Mock Replenishment Execution",
    "type": "code",
    "x": 4560,
    "y": -816
  },
  {
    "id": "af0dc655-e7b2-457b-a8db-f9ce1e3a944d",
    "name": "Update Replenishment Request After Execution",
    "type": "dataTable",
    "x": 5504,
    "y": -816
  },
  {
    "id": "2c734968-f5d9-44ae-8f99-8b1c75b7a786",
    "name": "Keep One Execution Item",
    "type": "code",
    "x": 4800,
    "y": -816
  },
  {
    "id": "c8d66cda-697c-438f-9551-f08705cc3282",
    "name": "Operations Outcome Monitoring",
    "type": "webhook",
    "x": -16,
    "y": 368,
    "webhookPath": "operations_outcome",
    "method": "POST"
  },
  {
    "id": "2a0b4c8d-fc64-4435-a749-a90c532b31b6",
    "name": "Sticky Note2",
    "type": "stickyNote",
    "x": 0,
    "y": 160,
    "note": "## check whether the executed action actually improved the business problem.",
    "stickyColor": "#5D98C6",
    "width": 720,
    "height": 80
  },
  {
    "id": "652c229b-941b-445b-aa88-6be7091bb48a",
    "name": "Prepare Outcome Data",
    "type": "code",
    "x": 208,
    "y": 368
  },
  {
    "id": "384faa7d-714b-4620-be27-050a790c56f5",
    "name": "Evaluate Outcome",
    "type": "code",
    "x": 1552,
    "y": 560
  },
  {
    "id": "05e423a9-fc28-4621-8821-e9ca98545165",
    "name": "Sticky Note3",
    "type": "stickyNote",
    "x": 176,
    "y": 576,
    "note": "*The previous node calculates improvement. This node determines whether the improvement is good enough according to predefined business targets.*",
    "stickyColor": "#794DCB",
    "width": 320,
    "height": 128
  },
  {
    "id": "f754648a-5ab9-481c-91b2-29b8c601508d",
    "name": "operations_outcomes",
    "type": "dataTable",
    "x": 688,
    "y": -960
  },
  {
    "id": "5c4c87de-5bc7-4b68-ac31-e8b1241d4fd9",
    "name": "Sticky Note4",
    "type": "stickyNote",
    "x": 2672,
    "y": -112,
    "note": "Your existing operations_decisions table stores:\n\nWhat the system decided.\n\nYour replenishment_requests table stores:\n\nWhat operational request was created and its current status.\n\nThe new operations_outcomes table stores:\n\nWhether the action actually worked.",
    "stickyColor": "#381F56",
    "width": 512,
    "height": 288
  },
  {
    "id": "575136f9-ceb7-45c5-aac8-e9eabc706323",
    "name": "Validate Status type",
    "type": "code",
    "x": 432,
    "y": 0
  },
  {
    "id": "36892ea3-fbbb-4e21-b349-7a3a01d5605a",
    "name": "Sticky Note5",
    "type": "stickyNote",
    "x": 2768,
    "y": -272,
    "note": "## Operations Decision Engine",
    "stickyColor": "#4D2F65",
    "width": 224,
    "height": 96
  },
  {
    "id": "c138289f-e0b5-4d13-a693-3fd57d261b1c",
    "name": "Operations Decision",
    "type": "dataTable",
    "x": 688,
    "y": -656
  },
  {
    "id": "cfdbd9af-2020-452a-9f13-a9310171b0f7",
    "name": "Prepare Request Closure",
    "type": "code",
    "x": 2448,
    "y": 560
  },
  {
    "id": "727f8efd-9a95-453b-bfbd-eea5c8cbb629",
    "name": "Update Replenishment Request1",
    "type": "dataTable",
    "x": 2672,
    "y": 560
  },
  {
    "id": "ef29bfb3-8420-49ad-9fa0-c21c88b00d47",
    "name": "audit_log",
    "type": "dataTable",
    "x": 688,
    "y": -1104
  },
  {
    "id": "2844c9e3-8cb2-4eb0-af3c-62ea22fcb172",
    "name": "Create AI Audit Event",
    "type": "code",
    "x": 1344,
    "y": -432
  },
  {
    "id": "9c0c2090-f091-4a8b-b975-98accbecc696",
    "name": "Create Approval Audit Event",
    "type": "code",
    "x": 2720,
    "y": -720
  },
  {
    "id": "80141442-570b-4daf-b91f-c5078a0d25ea",
    "name": "adding approval status for audit_log",
    "type": "dataTable",
    "x": 2940,
    "y": -720
  },
  {
    "id": "4c7cb5f2-c1f7-4eb0-af8b-17da42eb9bee",
    "name": "Insert Audit Event for audit_log",
    "type": "dataTable",
    "x": 1552,
    "y": -432
  },
  {
    "id": "01504c18-124c-4088-8b13-3d5afce2ae86",
    "name": "Insert Execution Audit",
    "type": "dataTable",
    "x": 5280,
    "y": -816
  },
  {
    "id": "d657b137-b117-4304-af47-ce11037dfb1d",
    "name": "Create Execution Audit Event",
    "type": "code",
    "x": 5056,
    "y": -816
  },
  {
    "id": "112efdaa-b8f7-40b8-b5e4-36b53124127f",
    "name": "Insert Outcome Record to operatioms outcome",
    "type": "dataTable",
    "x": 2224,
    "y": 560
  },
  {
    "id": "9d3ddc1b-169c-4bcc-abcf-ce2507c242b3",
    "name": "adding execution success to audit_log",
    "type": "dataTable",
    "x": 2000,
    "y": 560
  },
  {
    "id": "513c046b-cc3a-4a55-a794-d7da6885543f",
    "name": "Outcome Audit Event",
    "type": "code",
    "x": 1776,
    "y": 560
  },
  {
    "id": "477b746e-76db-4ad0-b0ec-2631394e3865",
    "name": "If req already exists",
    "type": "dataTable",
    "x": 3664,
    "y": -720
  },
  {
    "id": "47d28761-0a35-4836-a930-d142044709a6",
    "name": "Classify Duplicate Request",
    "type": "code",
    "x": 3888,
    "y": -720
  },
  {
    "id": "61e5b31e-68d3-45e0-8986-29f357cf3347",
    "name": "Sticky Note6",
    "type": "stickyNote",
    "x": 3936,
    "y": -944,
    "note": "duplicate_case is 1 when a matching case_id exists.\n\n\n\nduplicate_case is 0 when no matching case_id",
    "stickyColor": "#3F2352",
    "width": 480
  },
  {
    "id": "21b672aa-eb68-4d9c-9a02-d09fe14e99fe",
    "name": "Prepare Duplicate Response",
    "type": "code",
    "x": 6032,
    "y": -704
  },
  {
    "id": "968f38a3-4e4c-4434-8dc5-49b4fedb0be6",
    "name": "If_duplicate",
    "type": "if",
    "x": 4096,
    "y": -720
  },
  {
    "id": "ba0b1572-aedc-444b-b547-d969423455e0",
    "name": "classify code for \"if\" node ahead",
    "type": "code",
    "x": 2208,
    "y": -416
  },
  {
    "id": "f415ab67-daf6-4fd1-9f23-982af0149f67",
    "name": "If",
    "type": "if",
    "x": 2960,
    "y": -416
  },
  {
    "id": "b99b2ac2-5f65-4a91-9d7d-5ae292ac2e45",
    "name": "code for audit entry for non replenishment \"monitoring etc\"",
    "type": "code",
    "x": 3728,
    "y": -400
  },
  {
    "id": "55ae528f-9d65-4579-83bb-4dd2639f9324",
    "name": "Insert row",
    "type": "dataTable",
    "x": 3952,
    "y": -400
  },
  {
    "id": "139561de-66e7-40a1-8d86-6f14d8785086",
    "name": "if invalid input",
    "type": "if",
    "x": 432,
    "y": 368
  },
  {
    "id": "4ce05da2-48ef-4779-a3c7-36d2e5154115",
    "name": "Prepare Invalid response",
    "type": "code",
    "x": 656,
    "y": 272
  },
  {
    "id": "b88a4bba-cce5-4dde-9e96-22df66303271",
    "name": "Validate Request Reference",
    "type": "code",
    "x": 1104,
    "y": 464
  },
  {
    "id": "498e5cdf-6912-4751-b697-4ebd69088cea",
    "name": "Lookup Operations Decision",
    "type": "dataTable",
    "x": 880,
    "y": 464
  },
  {
    "id": "d21b4045-5810-46f9-b02c-0e10f7f63462",
    "name": "Lookup Replenishment Request",
    "type": "dataTable",
    "x": 656,
    "y": 464
  },
  {
    "id": "a4efc07d-d6cc-4d43-9ade-0eab2e6d654d",
    "name": "IF Invalid Reference?",
    "type": "if",
    "x": 1328,
    "y": 464
  },
  {
    "id": "77e75a28-3744-41b8-a6cb-8003cb91cbaf",
    "name": "Error response for invalid req/case-id",
    "type": "code",
    "x": 1552,
    "y": 368
  },
  {
    "id": "6bb4e230-a1fd-4236-bd39-c9bf31e5a7a6",
    "name": "http 200 (ok)",
    "type": "respondToWebhook",
    "x": 2896,
    "y": 560
  },
  {
    "id": "97da090a-272d-46a5-9004-62b959bc99f2",
    "name": "http 404 (invalid input)",
    "type": "respondToWebhook",
    "x": 1776,
    "y": 368
  },
  {
    "id": "34dbfba3-0bd1-4faf-880a-209c2a544060",
    "name": "http 400 (bad request / invalid metric)",
    "type": "respondToWebhook",
    "x": 880,
    "y": 272
  },
  {
    "id": "b9d21c44-59e2-4ef8-a148-73b8e45ef011",
    "name": "Prepare Not Found Response",
    "type": "code",
    "x": 1104,
    "y": 112
  },
  {
    "id": "c419fa77-8321-4d19-94b2-0947ba987212",
    "name": "Respond 404 (Request Not Found)",
    "type": "respondToWebhook",
    "x": 1328,
    "y": 112
  },
  {
    "id": "a1b2c3d4-1111-4444-8888-100000000001",
    "name": "Prepare Awaiting Approval",
    "type": "code",
    "x": 1520,
    "y": -704
  },
  {
    "id": "a1b2c3d4-1111-4444-8888-100000000002",
    "name": "Insert Awaiting Decision",
    "type": "dataTable",
    "x": 1710,
    "y": -704
  },
  {
    "id": "a1b2c3d4-1111-4444-8888-100000000003",
    "name": "Respond Awaiting Approval",
    "type": "respondToWebhook",
    "x": 1900,
    "y": -704
  },
  {
    "id": "a1b2c3d4-1111-4444-8888-100000000004",
    "name": "Insert Rejection Audit",
    "type": "dataTable",
    "x": 2940,
    "y": -560
  },
  {
    "id": "a1b2c3d4-1111-4444-8888-100000000005",
    "name": "Update Rejected Decision",
    "type": "dataTable",
    "x": 3168,
    "y": -560
  }
]

export const N8N_WORKFLOW_EDGES: N8nWorkflowEdge[] = [
  {
    "from": "Webhook",
    "to": "adding exe id & case id",
    "branch": 0
  },
  {
    "from": "Wait",
    "to": "Approval request ",
    "branch": 0
  },
  {
    "from": "HTTP Request for my ollama AI",
    "to": "AI string to json obj ",
    "branch": 0
  },
  {
    "from": "code for kpi and calc.",
    "to": "HTTP Request for my ollama AI",
    "branch": 0
  },
  {
    "from": "AI string to json obj ",
    "to": "RIsk and human intervention analyzer",
    "branch": 0
  },
  {
    "from": "Approval request ",
    "to": "got approval ??",
    "branch": 0
  },
  {
    "from": "got approval ??",
    "to": "Create Approval Audit Event",
    "branch": 0
  },
  {
    "from": "got approval ??",
    "to": "rejected so not executed",
    "branch": 1
  },
  {
    "from": "approved then now executed",
    "to": "Prepare Replenishment Request",
    "branch": 0
  },
  {
    "from": "rejected so not executed",
    "to": "Insert Rejection Audit",
    "branch": 0
  },
  {
    "from": "add executions to database",
    "to": "Respond to Webhook",
    "branch": 0
  },
  {
    "from": "human approval required ??",
    "to": "Prepare Awaiting Approval",
    "branch": 0
  },
  {
    "from": "human approval required ??",
    "to": "classify code for \"if\" node ahead",
    "branch": 1
  },
  {
    "from": "RIsk and human intervention analyzer",
    "to": "Create AI Audit Event",
    "branch": 0
  },
  {
    "from": "adding schema",
    "to": "code for audit entry for non replenishment \"monitoring etc\"",
    "branch": 0
  },
  {
    "from": "adding exe id & case id",
    "to": "code for kpi and calc.",
    "branch": 0
  },
  {
    "from": "Prepare Replenishment Request",
    "to": "If req already exists",
    "branch": 0
  },
  {
    "from": "Insert Replenishment Request",
    "to": "Mock Replenishment Execution",
    "branch": 0
  },
  {
    "from": "Webhook1",
    "to": "Validate Status Update",
    "branch": 0
  },
  {
    "from": "Validate Status Update",
    "to": "Validate Status type",
    "branch": 0
  },
  {
    "from": "Find Replenishment Request",
    "to": "Request Found?",
    "branch": 0
  },
  {
    "from": "Request Found?",
    "to": "Update Replenishment Request",
    "branch": 0
  },
  {
    "from": "Request Found?",
    "to": "Prepare Not Found Response",
    "branch": 1
  },
  {
    "from": "Update Replenishment Request",
    "to": "Prepare Status Response",
    "branch": 0
  },
  {
    "from": "Prepare Status Response",
    "to": "Respond to Webhook1",
    "branch": 0
  },
  {
    "from": "Finalize Approved Execution",
    "to": "add executions to database",
    "branch": 0
  },
  {
    "from": "Mock Replenishment Execution",
    "to": "Keep One Execution Item",
    "branch": 0
  },
  {
    "from": "Update Replenishment Request After Execution",
    "to": "Finalize Approved Execution",
    "branch": 0
  },
  {
    "from": "Keep One Execution Item",
    "to": "Create Execution Audit Event",
    "branch": 0
  },
  {
    "from": "Operations Outcome Monitoring",
    "to": "Prepare Outcome Data",
    "branch": 0
  },
  {
    "from": "Prepare Outcome Data",
    "to": "if invalid input",
    "branch": 0
  },
  {
    "from": "Evaluate Outcome",
    "to": "Outcome Audit Event",
    "branch": 0
  },
  {
    "from": "Validate Status type",
    "to": "Find Replenishment Request",
    "branch": 0
  },
  {
    "from": "Prepare Request Closure",
    "to": "Update Replenishment Request1",
    "branch": 0
  },
  {
    "from": "Update Replenishment Request1",
    "to": "http 200 (ok)",
    "branch": 0
  },
  {
    "from": "Create AI Audit Event",
    "to": "Insert Audit Event for audit_log",
    "branch": 0
  },
  {
    "from": "Create Approval Audit Event",
    "to": "adding approval status for audit_log",
    "branch": 0
  },
  {
    "from": "adding approval status for audit_log",
    "to": "approved then now executed",
    "branch": 0
  },
  {
    "from": "Insert Audit Event for audit_log",
    "to": "human approval required ??",
    "branch": 0
  },
  {
    "from": "Insert Execution Audit",
    "to": "Update Replenishment Request After Execution",
    "branch": 0
  },
  {
    "from": "Create Execution Audit Event",
    "to": "Insert Execution Audit",
    "branch": 0
  },
  {
    "from": "Insert Outcome Record to operatioms outcome",
    "to": "Prepare Request Closure",
    "branch": 0
  },
  {
    "from": "adding execution success to audit_log",
    "to": "Insert Outcome Record to operatioms outcome",
    "branch": 0
  },
  {
    "from": "Outcome Audit Event",
    "to": "adding execution success to audit_log",
    "branch": 0
  },
  {
    "from": "If req already exists",
    "to": "Classify Duplicate Request",
    "branch": 0
  },
  {
    "from": "Classify Duplicate Request",
    "to": "If_duplicate",
    "branch": 0
  },
  {
    "from": "Prepare Duplicate Response",
    "to": "Respond to Webhook",
    "branch": 0
  },
  {
    "from": "If_duplicate",
    "to": "Insert Replenishment Request",
    "branch": 0
  },
  {
    "from": "If_duplicate",
    "to": "Prepare Duplicate Response",
    "branch": 1
  },
  {
    "from": "classify code for \"if\" node ahead",
    "to": "If",
    "branch": 0
  },
  {
    "from": "If",
    "to": "Prepare Replenishment Request",
    "branch": 0
  },
  {
    "from": "If",
    "to": "adding schema",
    "branch": 1
  },
  {
    "from": "code for audit entry for non replenishment \"monitoring etc\"",
    "to": "Insert row",
    "branch": 0
  },
  {
    "from": "Insert row",
    "to": "add executions to database",
    "branch": 0
  },
  {
    "from": "if invalid input",
    "to": "Prepare Invalid response",
    "branch": 0
  },
  {
    "from": "if invalid input",
    "to": "Lookup Replenishment Request",
    "branch": 1
  },
  {
    "from": "Prepare Invalid response",
    "to": "http 400 (bad request / invalid metric)",
    "branch": 0
  },
  {
    "from": "Validate Request Reference",
    "to": "IF Invalid Reference?",
    "branch": 0
  },
  {
    "from": "Lookup Operations Decision",
    "to": "Validate Request Reference",
    "branch": 0
  },
  {
    "from": "Lookup Replenishment Request",
    "to": "Lookup Operations Decision",
    "branch": 0
  },
  {
    "from": "IF Invalid Reference?",
    "to": "Error response for invalid req/case-id",
    "branch": 0
  },
  {
    "from": "IF Invalid Reference?",
    "to": "Evaluate Outcome",
    "branch": 1
  },
  {
    "from": "Error response for invalid req/case-id",
    "to": "http 404 (invalid input)",
    "branch": 0
  },
  {
    "from": "Prepare Not Found Response",
    "to": "Respond 404 (Request Not Found)",
    "branch": 0
  },
  {
    "from": "Prepare Awaiting Approval",
    "to": "Insert Awaiting Decision",
    "branch": 0
  },
  {
    "from": "Insert Awaiting Decision",
    "to": "Respond Awaiting Approval",
    "branch": 0
  },
  {
    "from": "Respond Awaiting Approval",
    "to": "Wait",
    "branch": 0
  },
  {
    "from": "Insert Rejection Audit",
    "to": "Update Rejected Decision",
    "branch": 0
  }
]
