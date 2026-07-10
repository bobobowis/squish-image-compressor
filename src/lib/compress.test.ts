import { describe, it, expect } from "vitest";
import {
  formatBytes,
  percentSaved,
  clampQuality,
  outputFilename,
  scaledDimensions,
} from "./compress";

describe("formatBytes", () => {
  it("shows bytes below 1 KB", () => {
    expect(formatBytes(512)).toBe("512 B");
  });
  it("shows one decimal for small KB/MB", () => {
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });
  it("drops the decimal at/above 10 units", () => {
    expect(formatBytes(10 * 1024)).toBe("10 KB");
  });
  it("handles bad input", () => {
    expect(formatBytes(-1)).toBe("—");
    expect(formatBytes(NaN)).toBe("—");
  });
});

describe("percentSaved", () => {
  it("computes the reduction", () => {
    expect(percentSaved(1000, 250)).toBe(75);
  });
  it("never goes negative when the file grew", () => {
    expect(percentSaved(1000, 1500)).toBe(0);
  });
  it("is safe for a zero original", () => {
    expect(percentSaved(0, 0)).toBe(0);
  });
});

describe("clampQuality", () => {
  it("clamps out-of-range values", () => {
    expect(clampQuality(2)).toBe(1);
    expect(clampQuality(0)).toBe(0.05);
  });
  it("passes valid values through", () => {
    expect(clampQuality(0.6)).toBe(0.6);
  });
  it("falls back on NaN", () => {
    expect(clampQuality(NaN)).toBe(0.8);
  });
});

describe("outputFilename", () => {
  it("swaps the extension for the chosen format", () => {
    expect(outputFilename("holiday.PNG", "image/jpeg")).toBe(
      "holiday-squished.jpg",
    );
    expect(outputFilename("receipt.jpeg", "image/webp")).toBe(
      "receipt-squished.webp",
    );
  });
  it("handles names without an extension", () => {
    expect(outputFilename("scan", "image/png")).toBe("scan-squished.png");
  });
});

describe("scaledDimensions", () => {
  it("leaves small images untouched", () => {
    expect(scaledDimensions(800, 600, 2000)).toEqual({ width: 800, height: 600 });
  });
  it("scales the longest edge down to the cap", () => {
    expect(scaledDimensions(4000, 2000, 2000)).toEqual({
      width: 2000,
      height: 1000,
    });
  });
  it("is a no-op with no cap", () => {
    expect(scaledDimensions(9000, 9000)).toEqual({ width: 9000, height: 9000 });
  });
});
