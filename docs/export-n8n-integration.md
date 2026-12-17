# Stakeholder Export API & n8n Automation Guide

Koyadash exposes a stateless, server-side export endpoint (`GET /api/export`) used by both the dashboard UI (on-demand downloads) and n8n (scheduled and event-driven stakeholder delivery).

---

## 1. Endpoint Contract

```http
GET /api/export?format=<pdf|xlsx|csv>&period=<last_30_days|last_90_days|ytd|custom>
```

### Query Parameters

| Parameter | Required | Values | Description |
| :--- | :--- | :--- | :--- |
| `format` | Yes | `pdf`, `xlsx`, `csv` | Export format. |
| `runId` | No | UUID | Pins the export to an exact `report_runs.id` (recommended for n8n event-driven runs). Overrides `period`/`start`/`end`. |
| `period` | No | `last_30_days`, `last_90_days`, `ytd`, `custom` | Period window to export (defaults to `last_30_days` when `runId` is omitted). |
| `start` | When `period=custom` | `YYYY-MM-DD` | Inclusive start date (UTC). |
| `end` | When `period=custom` | `YYYY-MM-DD` | Inclusive end date (UTC). |
| `archive` | No | `true` \| `1` | Uploads the generated file to Supabase Storage (`<periodKey>/<runId>/<filename>`) and creates a 7-day signed URL. Requires `x-export-api-key` header. |
| `response` | No | `binary` (default) \| `json` | When `archive=true&response=json`, returns archive metadata + `signedUrl` JSON instead of binary bytes. |

### Status Codes

- `200 OK`: Binary file stream (or JSON when `archive=true&response=json`) with `Content-Disposition: attachment` and `X-Report-Run-Id`.
- `400 Bad Request`: Invalid query parameters.
- `401 Unauthorized`: Missing or invalid `x-export-api-key` when `archive=true`.
- `404 Not Found`: No completed report snapshot exists for the requested period or `runId`.
- `409 Conflict`: Pinned `runId` exists but is still `running` / not completed.
- `503 Service Unavailable`: `archive=true` requested when `EXPORT_API_SECRET` is not configured.

---

## 2. Optional Archiving Setup (Supabase Storage)

To enable `archive=true` for automated n8n deliveries:

1. Create a private Storage bucket named `exports` (or custom name via `SUPABASE_EXPORT_BUCKET`) in Supabase.
2. Set these server environment variables on Koyadash:
   - `EXPORT_API_SECRET`: Strong random secret shared with n8n.
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key (server-only, never exposed to browser).
   - `SUPABASE_EXPORT_BUCKET`: Defaults to `exports`.
3. In n8n HTTP Request nodes, pass header:
   - `x-export-api-key: {{$env.KOYADASH_EXPORT_API_SECRET}}`

Archived paths are deterministic and idempotent (`upsert: true`):
`<periodKey>/<runId>/<filename>`

---

## 3. n8n Workflow Blueprints

### A. Scheduled Digest (Weekly / Monthly)
1. **Schedule Trigger** (e.g. Mondays 08:00 UTC for `last_30_days`, or 1st of month for `ytd`).
2. **HTTP Request (PDF)**:
   - `GET https://<koyadash-host>/api/export?format=pdf&period=last_30_days&archive=true`
   - Header: `x-export-api-key`
   - Response Format: `File` (captures binary PDF + `X-Export-Signed-Url` header).
3. **HTTP Request (Excel)**:
   - `GET https://<koyadash-host>/api/export?format=xlsx&period=last_30_days&archive=true`
   - Header: `x-export-api-key`
   - Response Format: `File`.
4. **Email Node (SMTP / Resend / Gmail)**:
   - Attach both the PDF and XLSX binaries.
5. **Slack Node**:
   - Post executive summary from Supabase `ai_insights` (or link to dashboard `https://<koyadash-host>/?period=last_30_days`), plus attach the PDF or include the `X-Export-Signed-Url` link.

### B. Event-Driven Delivery (Post-Run / Threshold Alert)
1. At the end of the existing n8n report generation workflow (after marking `report_runs.status = 'completed'`):
2. *(Optional)* **IF Node** checking alert thresholds (e.g. `warnings.length > 0`, `delivery_blocked_projects > 0`, or `ai_insights.operational_risks.length > 0`).
3. **HTTP Request (Pinned Run PDF)**:
   - `GET https://<koyadash-host>/api/export?format=pdf&runId={{$json.run_id}}&archive=true`
   - Header: `x-export-api-key`
4. Distribute via **Email** and/or **Slack** with the exact run's PDF and link back to the dashboard.
