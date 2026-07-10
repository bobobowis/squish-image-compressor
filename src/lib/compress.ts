/**
 * Squish — in-browser image compression.
 *
 * Everything here runs on the user's device: the source file is decoded with
 * `createImageBitmap`, drawn to a canvas, and re-encoded with `canvas.toBlob`.
 * No bytes ever leave the browser — that privacy wedge is the whole pitch.
 *
 * The pure helpers (format detection, size math, filenames) are split out and
 * unit-tested; the canvas path is a thin wrapper the tests skip (no DOM in the
 * node test env).
 */

export type OutputFormat = "image/jpeg" | "image/webp" | "image/png";

export interface CompressOptions {
  /** 0–1 encoder quality (ignored for PNG, which is lossless). */
  quality: number;
  /** Output MIME type. */
  format: OutputFormat;
  /** Longest-edge cap in px; images larger than this are scaled down. */
  maxDimension?: number;
}

export interface CompressResult {
  blob: Blob;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
}

const EXT: Record<OutputFormat, string> = {
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/png": "png",
};

/** Human-readable byte size, e.g. 1536 -> "1.5 KB". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`;
}

/**
 * Percentage saved going from `original` to `compressed`. Clamped to [0, 100];
 * a "compression" that grew the file reports 0 rather than a negative number.
 */
export function percentSaved(original: number, compressed: number): number {
  if (original <= 0) return 0;
  const saved = ((original - compressed) / original) * 100;
  if (saved < 0) return 0;
  return Math.round(saved);
}

/** Clamp encoder quality into the valid [0.05, 1] range. */
export function clampQuality(q: number): number {
  if (Number.isNaN(q)) return 0.8;
  return Math.min(1, Math.max(0.05, q));
}

/** Swap a source filename's extension for the chosen output format. */
export function outputFilename(name: string, format: OutputFormat): string {
  const base = name.replace(/\.[^.]+$/, "") || "image";
  return `${base}-squished.${EXT[format]}`;
}

/** Scale (w, h) so the longest edge is <= max, preserving aspect ratio. */
export function scaledDimensions(
  width: number,
  height: number,
  max?: number,
): { width: number; height: number } {
  if (!max || max <= 0) return { width, height };
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const ratio = max / longest;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

/**
 * Decode, optionally downscale, and re-encode an image entirely in the browser.
 * Rejects if the file can't be decoded or the canvas can't produce a blob.
 */
export async function compressImage(
  file: File,
  options: CompressOptions,
): Promise<CompressResult> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = scaledDimensions(
    bitmap.width,
    bitmap.height,
    options.maxDimension,
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Could not get a 2D canvas context.");
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const quality = clampQuality(options.quality);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, options.format, quality),
  );
  if (!blob) throw new Error("Encoding failed — the browser returned no data.");

  return {
    blob,
    width,
    height,
    originalBytes: file.size,
    compressedBytes: blob.size,
  };
}
