import { describe, expect, it } from "vitest";
import {
  formatAmount,
  formatDays,
  formatInteger,
  formatPercent,
  formatSignedAmount,
} from "@/lib/format";

describe("format", () => {
  it("formats neutral amounts and signed deltas without currency symbols", () => {
    expect(formatAmount(34200)).toBe("34,200");
    expect(formatAmount(2800.5)).toBe("2,800.5");
    expect(formatAmount(null)).toBe("—");
    expect(formatSignedAmount(1050)).toBe("+1,050");
    expect(formatSignedAmount(-500)).toBe("-500");
    expect(formatSignedAmount(0)).toBe("0");
  });

  it("formats 0–1 ratios as percentages", () => {
    expect(formatPercent(0.6)).toBe("60.0%");
    expect(formatPercent(0.013)).toBe("1.3%");
    expect(formatPercent(0)).toBe("0.0%");
    expect(formatPercent(null)).toBe("—");
  });

  it("formats days and integers", () => {
    expect(formatDays(6.5)).toBe("6.5d");
    expect(formatDays(null)).toBe("—");
    expect(formatInteger(1240)).toBe("1,240");
    expect(formatInteger(null)).toBe("—");
  });
});
