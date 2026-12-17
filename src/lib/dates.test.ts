import { describe, expect, it } from "vitest";
import {
  isIsoDateString,
  parseDashboardPeriodParams,
  resolveCustomWindow,
  resolvePresetWindow,
} from "@/lib/dates";

describe("dates", () => {
  const sampleRef = "2026-06-30";

  it("validates strict ISO calendar dates", () => {
    expect(isIsoDateString("2026-06-30")).toBe(true);
    expect(isIsoDateString("2025-01-01")).toBe(true);
    expect(isIsoDateString("2026-02-30")).toBe(false);
    expect(isIsoDateString("2026-13-01")).toBe(false);
    expect(isIsoDateString("not-a-date")).toBe(false);
  });

  it("resolves preset windows dynamically from any reference date", () => {
    const d30 = resolvePresetWindow("last_30_days", sampleRef);
    expect(d30.periodStart).toBe("2026-05-31");
    expect(d30.periodEnd).toBe("2026-06-30");
    expect(d30.dbPeriodKey).toBe("last_30_days");

    const d90 = resolvePresetWindow("last_90_days", sampleRef);
    expect(d90.periodStart).toBe("2026-04-01");
    expect(d90.periodEnd).toBe("2026-06-30");
    expect(d90.dbPeriodKey).toBe("last_90_days");

    const ytd = resolvePresetWindow("ytd", sampleRef);
    expect(ytd.periodStart).toBe("2026-01-01");
    expect(ytd.periodEnd).toBe("2026-06-30");
    expect(ytd.dbPeriodKey).toBe("ytd");

    // Works dynamically for another reference date without hardcoding
    const otherRef = resolvePresetWindow("ytd", "2025-09-15");
    expect(otherRef.periodStart).toBe("2025-01-01");
    expect(otherRef.periodEnd).toBe("2025-09-15");
  });

  it("validates custom ranges and rejects inverted or invalid dates", () => {
    const custom = resolveCustomWindow("2025-03-01", "2025-05-31", sampleRef);
    expect(custom.periodKey).toBe("custom");
    expect(custom.dbPeriodKey).toBe("custom_2025-03-01_2025-05-31");

    expect(() =>
      resolveCustomWindow("2026-06-15", "2026-06-01", sampleRef),
    ).toThrow(/on or before/);

    expect(() =>
      resolveCustomWindow("2026-02-30", "2026-03-01", sampleRef),
    ).toThrow(/Invalid custom_start/);
  });

  it("parses URL search params and falls back to last_30_days", () => {
    expect(parseDashboardPeriodParams({}, sampleRef).periodKey).toBe(
      "last_30_days",
    );
    expect(
      parseDashboardPeriodParams({ period: "last_90_days" }, sampleRef)
        .periodStart,
    ).toBe("2026-04-01");
    expect(
      parseDashboardPeriodParams(
        { period: "custom", start: "2025-06-01", end: "2025-06-30" },
        sampleRef,
      ).dbPeriodKey,
    ).toBe("custom_2025-06-01_2025-06-30");
    // Invalid custom range falls back safely
    expect(
      parseDashboardPeriodParams(
        { period: "custom", start: "2026-06-30", end: "2026-06-01" },
        sampleRef,
      ).periodKey,
    ).toBe("last_30_days");
  });
});
