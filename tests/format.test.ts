import { describe, expect, it } from "vitest";
import {
  formatBytes,
  formatDuration,
  formatMhz,
  formatPercent,
  clampPercent,
} from "@/utils/format";

describe("formatBytes", () => {
  it("formats zero and small values", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
  });

  it("formats byte units with correct magnitude", () => {
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(1024 ** 2)).toBe("1.0 MB");
    expect(formatBytes(1024 ** 3)).toBe("1.0 GB");
    expect(formatBytes(1536)).toBe("1.5 KB");
  });

  it("handles NaN and Infinity defensively", () => {
    expect(formatBytes(Number.NaN)).toBe("0 B");
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe("0 B");
  });
});

describe("formatDuration", () => {
  it("formats seconds, minutes, hours and days", () => {
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(125)).toBe("2m 5s");
    expect(formatDuration(3661)).toBe("1h 1m 1s");
    expect(formatDuration(90061)).toBe("1d 1h 1m 1s");
  });

  it("handles negative and NaN", () => {
    expect(formatDuration(-1)).toBe("—");
    expect(formatDuration(Number.NaN)).toBe("—");
  });
});

describe("formatPercent", () => {
  it("formats with a configurable precision", () => {
    expect(formatPercent(42.42)).toBe("42%");
    expect(formatPercent(42.42, 1)).toBe("42.4%");
    expect(formatPercent(Number.NaN)).toBe("0%");
  });
});

describe("formatMhz", () => {
  it("renders MHz and GHz", () => {
    expect(formatMhz(1200)).toBe("1.20 GHz");
    expect(formatMhz(450)).toBe("450 MHz");
    expect(formatMhz(null)).toBe("—");
  });
});

describe("clampPercent", () => {
  it("clamps to [0,100]", () => {
    expect(clampPercent(120)).toBe(100);
    expect(clampPercent(-5)).toBe(0);
    expect(clampPercent(42)).toBe(42);
  });
});
