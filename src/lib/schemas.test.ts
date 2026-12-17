import { describe, expect, it } from "vitest";
import {
  insightListSchema,
  numericMapSchema,
  triggerReportRequestSchema,
} from "@/lib/schemas";

describe("schemas", () => {
  it("normalizes { items: string[] } and bare string[] insight lists", () => {
    expect(insightListSchema.parse({ items: ["Risk A", "Risk B"] })).toEqual([
      "Risk A",
      "Risk B",
    ]);
    expect(insightListSchema.parse(["Action 1"])).toEqual(["Action 1"]);
    expect(insightListSchema.parse(null)).toEqual([]);
  });

  it("parses flat numeric JSONB breakdown maps", () => {
    expect(
      numericMapSchema.parse({ Inbound: 11400, Partner: "13350", Outbound: 9450 }),
    ).toEqual({ Inbound: 11400, Partner: 13350, Outbound: 9450 });
  });

  it("validates triggerReportRequestSchema for presets and custom ranges", () => {
    expect(
      triggerReportRequestSchema.safeParse({ period_key: "last_30_days" })
        .success,
    ).toBe(true);
    expect(
      triggerReportRequestSchema.safeParse({
        period_key: "custom",
        custom_start: "2025-01-01",
        custom_end: "2025-06-30",
      }).success,
    ).toBe(true);
    expect(
      triggerReportRequestSchema.safeParse({
        period_key: "custom",
        custom_start: "2026-06-30",
        custom_end: "2026-06-01",
      }).success,
    ).toBe(false);
    expect(
      triggerReportRequestSchema.safeParse({
        period_key: "custom",
      }).success,
    ).toBe(false);
  });
});
