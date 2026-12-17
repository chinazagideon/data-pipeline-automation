
### 1. Top Bar: Control & Trust Strip

* **Reporting Period Selector:** Dropdown or segmented toggle defaulting to the anchored windows: **Last 30 days** (`31 May – 30 June 2026`), **Last 90 days** (`1 April – 30 June 2026`), **Year to date** (`1 January – 30 June 2026`), plus a **Custom date range** picker.
* **Reference Date Badge:** Subtle indicator reading `Data anchored to 30 June 2026` alongside the last `n8n` sync timestamp from Supabase.
* **Data Quality Banner (Conditional):** Appears at the top whenever the selected period has warnings (e.g., *"3 Project Delivery records missing actual cost; 1 Sales record missing close date"*), with a click-to-expand drawer listing the exact affected records and skipped calculations.

---

### 2. AI Operational Insights Panel (Top Priority)

Placed above or right alongside the KPIs so stakeholders get the narrative before diving into the numbers. Every block reads directly from the `ai_insights` output in Supabase:

* **Executive Summary:** A crisp 2–4 sentence synthesis of what changed or matters most across Sales, Delivery, and People Ops during the selected period.
* **Operational Risks & Anomalies:** Bulleted flags highlighting underperformance, spikes, or bottlenecks (e.g., rising blocked projects, concentrated exits, or pipeline dips)—or a clear *"No meaningful issues detected"* state when clean.
* **Recommended Actions:** Concrete, manager-ready next steps tied directly to the numbers and risks above.

---

### 3. Departmental KPI Sections

Per the guide, labels stay strictly **period-agnostic** (e.g., `New hires`, `Exits`, `Active headcount`—never "this month") so they remain accurate whether the user views 30 days, 90 days, or a custom range.

#### Sales

* **KPI Cards:** Total leads, Closed won deals, Closed lost deals, Pipeline value, Revenue won, Win rate, Marketing spend, Cost per lead.
* **Breakdown Visual:** Horizontal bar chart or compact table showing **Revenue by lead source**.

#### Project Delivery

* **KPI Cards:** Active projects, Completed projects, Blocked projects, On-time completion rate, Average delay (days), Budget variance, Over-budget projects.
* **Breakdown Visual:** Stacked bar chart showing **Delivery load by team** (Active vs. Completed projects).

#### People Ops

* **KPI Cards:** Applications, Offers accepted, New hires, Exits, Active headcount, Time to hire (days), Offer acceptance time (days), Attrition rate.
* **Breakdown Visual:** Bar chart showing **Headcount by department** (active at period end).

---

### 4. Practical Implementation Note for Supabase → Dashboard

To keep the dashboard responsive when switching periods, each `n8n` run should key rows by a `period_key` (e.g., `last_30d`, `last_90d`, `ytd`, or `custom_YYYY-MM-DD_YYYY-MM-DD`). When a stakeholder changes the period selector, the dashboard simply queries Supabase for the matching `calculated_metrics` and `ai_insights` rows—and triggers the `n8n` webhook only if a custom range hasn't been computed yet.