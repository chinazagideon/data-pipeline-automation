src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                  # Main dashboard shell (reads URL searchParams)
│   └── api/
│       └── trigger-report/
│           └── route.ts          # Proxies custom-range POST to n8n Webhook
├── components/
│   ├── ui/                       # shadcn primitives (Card, Badge, Drawer, Tabs)
│   └── shared/                   # KpiCard, ReferenceDateBadge, EmptyState
├── features/
│   ├── period-selector/          # 30 Jun 2026 anchored presets + custom range picker
│   ├── ai-insights/              # ExecutiveSummary, RisksList, ActionsList
│   ├── data-quality/             # WarningBanner + expandable affected-records drawer
│   ├── sales/                    # SalesSection, RevenueBySourceChart
│   ├── project-delivery/         # DeliverySection, TeamLoadStackedChart
│   └── people-ops/               # PeopleOpsSection, HeadcountByDeptChart
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Browser client
│   │   ├── server.ts             # Server Component client
│   │   └── types.ts              # Generated via `supabase gen types typescript`
│   ├── dates.ts                  # REFERENCE_DATE = '2026-06-30' + window resolvers
│   ├── queries.ts                # Typed Supabase fetchers keyed by period_key
│   └── schemas.ts                # Zod schemas for metrics, warnings, AI insights
└── types/
    └── dashboard.ts              # Shared UI view-model types