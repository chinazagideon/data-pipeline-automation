## End-to-End Technical Handoff: Koya Talent AI Operations Reporting System

This specification consolidates all requirements from [Week 2: AI Operations Reporting System](https://flowery-triangle-1c6.notion.site/Week-2-AI-Operations-Reporting-System-42e9e57ebc648113a7bef3188172dde8?pvs=18) and the [Week 2 KPI and AI Insight Guide](https://www.notion.so/42e9e57ebc648171a354f0b6de675f66) into a single engineering handoff.

---

### 1. Business Expectations & Core Objective

* **Current Pain Point:** Koya Talent’s operating teams track work in separate tools, forcing leadership to rely on manual exports, copy-paste cleanup, and one-off analysis.
* **Target Outcome:** An automated reporting pipeline that unifies departmental data, filters records by a selected reporting window, computes standardized KPIs, generates AI-driven operational insights, persists outputs to a central database, and updates a stakeholder dashboard.
* **Dashboard Design Standard:** The dashboard does not need to be visually complex, but it must present metrics, warnings, and AI insights clearly enough for a stakeholder to understand business performance at a glance.

---

### 2. Mandatory Tech Stack & Workflow Pipeline

The technical team must build the solution using the required core stack (additional supporting tools or services may be incorporated where helpful):

* **Workflow Orchestration:** `n8n` (required)
* **AI Analysis Engine:** `Claude` via the `n8n` integration (required)
* **Database & Source of Truth:** `Supabase` (required — the dashboard must read directly from Supabase)

**End-to-End Execution Flow (5 Stages):**

1. **Trigger Automation:** Execute when the dashboard needs to be updated (manual trigger, scheduled trigger, webhook, or another trigger suited to the build).
2. **Collect Data:** Extract raw records from all three departmental sources.
3. **Filter, Clean & Calculate Metrics:** Apply the selected reporting period filter *before* computing KPIs, clean records, and log data quality warnings.
4. **Generate AI Insights:** Send a concise summary of pre-calculated metrics and data issues to Claude.
5. **Persist & Update Dashboard:** Write cleaned records, calculated metrics, and AI insights to Supabase, updating the dashboard reading from Supabase.

---

### 3. Data Sources & Ingestion Specifications

All three datasets cover **January 2025 through June 2026**.

1. **Sales:** [Sales (Google Sheets)](https://docs.google.com/spreadsheets/d/153Cvbp30zyOXsLnZVU-5-mGe4eK-8utWxtwbRYuYH4s/edit) — pipeline activity records.
2. **Project Delivery:** [Project Delivery (Airtable)](https://airtable.com/appMqfGYWUqSaZROI/shrl5irvrtWr1XrLr) — client project records.
3. **People Ops:** [People Ops (public mock API)](https://week2-people-ops-api.vercel.app/api/people-ops) — internal API returning JSON records.
* **n8n Node:** Use n8n’s **HTTP Request** node (`GET` request).
* **Supported Optional Query Filters:**
* `?start=2026-01-01&end=2026-06-30`
* `?department=Engineering`
* `?status=Exited`





---

### 4. Reporting Periods & Reference Date Rules

* **Mandatory Reference Date:** **30 June 2026**. Build all relative reporting windows as though the report is being executed on **30 June 2026**, *not* today’s calendar date. Because source data ends in June 2026, anchoring periods to today’s date will return zero records.
* **Order of Operations:** Filter source records by the selected reporting period **before** running any KPI calculations.
* **Minimum Supported Periods:**
* **Last 30 days:** `31 May – 30 June 2026`
* **Last 90 days:** `1 April – 30 June 2026`
* **Year to date:** `1 January – 30 June 2026`
* **Custom date range:** User-defined start and end dates



---

### 5. KPI Definitions & Data Hygiene Logic

Compute all metrics below for the selected reporting period inside `n8n` prior to calling Claude.

#### A. Sales Metrics

| Metric | Definition |
| --- | --- |
| **Total leads** | Count of Sales records in the selected period |
| **Closed won deals** | Count of records where status is `Closed Won` |
| **Closed lost deals** | Count of records where status is `Closed Lost` |
| **Pipeline value** | Sum of deal amount for open deals — status `Qualified` or `Proposal Sent` |
| **Revenue won** | Sum of deal amount for closed won deals |
| **Win rate** | Closed won deals divided by (`closed won` + `closed lost` deals) |
| **Marketing spend** | Sum or period-adjusted total marketing spend |
| **Cost per lead** | Marketing spend divided by total leads |
| **Revenue by lead source** | Revenue won grouped by lead source |

* **Sales Data Quality Rule:** If any calculation cannot be completed due to missing data, record the issue as a **data quality warning**.

#### B. Project Delivery Metrics

| Metric | Definition |
| --- | --- |
| **Active projects** | Count of projects in progress or blocked during the selected period |
| **Completed projects** | Count of projects completed during the selected period |
| **Blocked projects** | Count of projects with `Blocked` status |
| **On-time completion rate** | Completed projects finished on or before due date divided by completed projects with due dates |
| **Average delay** | Average days between due date and completed date for late completed projects |
| **Budget variance** | Actual cost minus budgeted cost |
| **Over-budget projects** | Count of completed projects where actual cost exceeds budgeted cost |
| **Delivery load by team** | Active and completed projects grouped by team |

* **Project Delivery Data Quality Rule:** If a project is missing a **due date**, **completed date**, or **actual cost**, **keep the record** in the dataset and add a **data quality warning**.

#### C. People Ops Metrics

| Metric | Definition |
| --- | --- |
| **Applications** | Count of applications created in the selected period |
| **Offers accepted** | Count of records with an offer accepted date in the selected period |
| **New hires** | Count of records with a start date in the selected period |
| **Exits** | Count of records with an exit date in the selected period |
| **Active headcount** | Count of employees active at the end of the selected period |
| **Time to hire** | Average days from application date to start date |
| **Offer acceptance time** | Average days from application date to offer accepted date |
| **Attrition rate** | Exits divided by active headcount at the start of the selected period |
| **Headcount by department** | Active headcount grouped by department |

---

### 6. AI Operational Insights Specification (Claude via n8n)

* **Input Payload Design:** Do **not** pass raw row-level records to Claude. Compute the core KPIs in `n8n` first, then pass Claude a concise summary containing the calculated numbers and any detected data issues.
* **Explicit Data Issues to Surface in Prompt Context:**
* Blank dates (e.g., missing due dates, completed dates, or milestone dates)
* Missing statuses or missing costs
* Skipped records or incomplete metric calculations
* Any department with zero records/data for the selected period


* **Required AI Analysis Outputs:**
* Executive summary of cross-departmental performance
* Identified trends, anomalies, and operational risks
* Concrete recommended actions for leadership



---

### 7. Supabase Persistence & Dashboard Deliverables

* **Supabase Data Storage:** Each workflow execution must store three distinct outputs in Supabase:
1. **Cleaned records** (normalized departmental data)
2. **Calculated metrics** (period-scoped KPIs across all three departments + data quality warnings)
3. **AI insights** (Claude’s structured executive summary, risks/anomalies, and recommended actions)


* **Required Dashboard Elements (reading directly from Supabase):**
1. Selected reporting period
2. Sales metrics
3. Project Delivery metrics
4. People Ops metrics
5. AI-generated executive summary
6. AI-generated operational risks or anomalies
7. AI-generated recommended actions
8. Data quality warnings, where relevant



---

### 8. Pre-Submission Validation & Test Cases

The engineering team must verify and sign off on all three test cases before handoff completion:

1. **Test Case 1 — Source Retrieval Accuracy**
* **Procedure:** Run the extraction nodes for Google Sheets, Airtable, and the People Ops HTTP endpoint.
* **Pass Criteria:** Retrieved record counts and values match the underlying source data across all three systems.


2. **Test Case 2 — Selected-Period Reporting (Anchored to 30 June 2026)**
* **Procedure:** Execute the workflow and switch the dashboard across at least two reporting periods (e.g., *Last 30 days*: `31 May – 30 June 2026` and *Year to date*: `1 January – 30 June 2026`).
* **Pass Criteria:** All metrics, data quality warnings, and AI insights dynamically update to reflect the selected period without returning empty results.


3. **Test Case 3 — Metric Calculation Validation**
* **Procedure:** Manually calculate a sample of KPIs across Sales, Project Delivery, and People Ops from the raw source data and compare against workflow outputs.
* **Pass Criteria:** Workflow aggregation formulas and edge-case handling match manual calculations with zero discrepancies.

Instruction:
acknowledge this context data, then lets work through what a dashboard grounded in the context of project requirements and specs would look like in practice.