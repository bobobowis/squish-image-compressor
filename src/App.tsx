import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "./lib/analytics";
import {
  compressImage,
  formatBytes,
  outputFilename,
  percentSaved,
  type CompressResult,
  type OutputFormat,
} from "./lib/compress";

const MAX_DIMENSION = 2560;

// Phase 0 monetization probe (LAB-14). Zero-spend, no-backend willingness-to-pay
// signals: the analytics events are the instrument, not the destinations.
// GitHub Sponsors is free to set up and takes no card — swap TIP_URL if the
// studio picks a different tip target.
const TIP_URL = "https://github.com/sponsors/bobobowis";
const STUDIO_URL = "https://github.com/bobobowis";

const FORMATS: { value: OutputFormat; label: string }[] = [
  { value: "image/jpeg", label: "JPEG" },
  { value: "image/webp", label: "WebP (smaller)" },
  { value: "image/png", label: "PNG (lossless)" },
];

interface Done {
  result: CompressResult;
  url: string;
  filename: string;
}

export default function App() {
  const [quality, setQuality] = useState(0.7);
  const [format, setFormat] = useState<OutputFormat>("image/jpeg");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [source, setSource] = useState<File | null>(null);
  const [proNotified, setProNotified] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Which source we've already counted as a completed compression, so tweaking
  // quality/format on a loaded image doesn't re-fire the primary success event.
  const trackedSource = useRef<File | null>(null);

  // Re-compress whenever the source image OR the quality/format settings change.
  // This is what makes the slider/format controls live: previously they only
  // updated state and nothing recompressed an already-loaded image.
  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    const run = async () => {
      setError(null);
      setBusy(true);
      try {
        const result = await compressImage(source, {
          quality,
          format,
          maxDimension: MAX_DIMENSION,
        });
        if (cancelled) return;
        const url = URL.createObjectURL(result.blob);
        setDone((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return { result, url, filename: outputFilename(source.name, format) };
        });
        // Primary success event: a real compression completed on-device. Fire
        // once per newly-added image, not on every slider tick, to keep the
        // conversion metric honest.
        if (trackedSource.current !== source) {
          trackedSource.current = source;
          track("compress_done", {
            format,
            saved_pct: percentSaved(result.originalBytes, result.compressedBytes),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Compression failed.");
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    };
    // Debounce so dragging the quality slider fires one compression, not one
    // per pixel of travel.
    const timer = setTimeout(run, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [source, quality, format]);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("That doesn't look like an image file.");
      return;
    }
    setError(null);
    setProNotified(false); // new image → reset the Pro-interest confirmation
    track("image_added", { type: file.type, kb: Math.round(file.size / 1024) });
    setSource(file); // the effect above performs the actual compression
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) void handleFile(file);
    },
    [handleFile],
  );

  const saved = done
    ? percentSaved(done.result.originalBytes, done.result.compressedBytes)
    : 0;

  return (
    <main style={styles.main}>
      <header style={{ textAlign: "center" }}>
        <h1 style={styles.h1}>Squish</h1>
        <p style={styles.tagline}>
          Make an image smaller. <strong>100% in your browser</strong> — your
          file never leaves your device.
        </p>
      </header>

      <div
        role="button"
        tabIndex={0}
        aria-label="Add an image to compress"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        style={{
          ...styles.dropzone,
          borderColor: dragging ? "#2563eb" : "#cbd5e1",
          background: dragging ? "#eff6ff" : "#f8fafc",
        }}
      >
        <p style={{ margin: 0, fontWeight: 600 }}>
          {busy ? "Squishing…" : "Drop an image here"}
        </p>
        <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
          or click to choose a file
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = "";
          }}
        />
      </div>

      <div style={styles.controls}>
        <label style={styles.control}>
          <span>
            Quality: <strong>{Math.round(quality * 100)}%</strong>
          </span>
          <input
            type="range"
            min={5}
            max={100}
            value={Math.round(quality * 100)}
            disabled={format === "image/png"}
            onChange={(e) => setQuality(Number(e.target.value) / 100)}
          />
        </label>
        <label style={styles.control}>
          <span>Format</span>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as OutputFormat)}
          >
            {FORMATS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p style={styles.error}>{error}</p>}

      {done && !error && (
        <section style={styles.result}>
          <img src={done.url} alt="Compressed preview" style={styles.preview} />
          <div style={styles.stats}>
            <div>
              <div style={styles.statLabel}>Before</div>
              <div style={styles.statValue}>
                {formatBytes(done.result.originalBytes)}
              </div>
            </div>
            <div style={{ fontSize: 24, color: "#94a3b8" }}>→</div>
            <div>
              <div style={styles.statLabel}>After</div>
              <div style={{ ...styles.statValue, color: "#16a34a" }}>
                {formatBytes(done.result.compressedBytes)}
              </div>
            </div>
            <div style={styles.savedBadge}>−{saved}%</div>
          </div>
          <a
            href={done.url}
            download={done.filename}
            onClick={() => track("download", { saved_pct: saved })}
            style={styles.download}
          >
            Download {done.filename}
          </a>
          <p style={styles.dims}>
            {done.result.width}×{done.result.height}px · re-encoded on your device
          </p>

          {/* Phase 0 Pro-interest probe (LAB-14): the click is the signal — no
              backend, no email capture. Shows a lightweight confirmation. */}
          <div style={styles.proBox}>
            {proNotified ? (
              <p style={styles.proThanks} role="status">
                Noted — thanks! 🎉 Every click helps us decide if Pro is worth building.
              </p>
            ) : (
              <>
                <p style={styles.proPitch}>
                  Want batch/bulk compression &amp; an API?
                </p>
                <button
                  type="button"
                  style={styles.proButton}
                  onClick={() => {
                    track("pro_interest");
                    setProNotified(true);
                  }}
                >
                  I'd want Pro
                </button>
              </>
            )}
          </div>
        </section>
      )}

      <div style={styles.support}>
        <a
          href={TIP_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("tip_click")}
          style={styles.supportLink}
        >
          ☕ Support this tool
        </a>
        <span style={styles.supportSep}>·</span>
        <a
          href={STUDIO_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("crosspromo_click")}
          style={styles.supportLink}
        >
          More tools by 00-lab →
        </a>
      </div>

      <footer style={styles.footer}>
        No uploads. No sign-up. Built by{" "}
        <a href={STUDIO_URL} style={styles.link}>
          00-lab
        </a>
        .
      </footer>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  main: {
    fontFamily: "system-ui, sans-serif",
    maxWidth: 560,
    margin: "3rem auto",
    padding: "0 1rem",
    lineHeight: 1.5,
    color: "#0f172a",
  },
  h1: { fontSize: 40, margin: "0 0 4px", letterSpacing: -1 },
  tagline: { margin: "0 0 8px", color: "#475569" },
  dropzone: {
    border: "2px dashed #cbd5e1",
    borderRadius: 12,
    padding: "40px 16px",
    textAlign: "center",
    cursor: "pointer",
    transition: "border-color .15s, background .15s",
    marginTop: 16,
  },
  controls: { display: "flex", gap: 16, marginTop: 20, flexWrap: "wrap" },
  control: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    flex: 1,
    minWidth: 200,
    fontSize: 14,
  },
  error: {
    color: "#b91c1c",
    background: "#fef2f2",
    padding: "10px 12px",
    borderRadius: 8,
    marginTop: 16,
  },
  result: {
    marginTop: 24,
    padding: 16,
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    background: "#fff",
  },
  preview: {
    maxWidth: "100%",
    maxHeight: 220,
    display: "block",
    margin: "0 auto 16px",
    borderRadius: 8,
  },
  stats: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    flexWrap: "wrap",
  },
  statLabel: { fontSize: 12, color: "#64748b", textTransform: "uppercase" },
  statValue: { fontSize: 22, fontWeight: 700 },
  savedBadge: {
    background: "#dcfce7",
    color: "#166534",
    padding: "4px 10px",
    borderRadius: 999,
    fontWeight: 700,
  },
  download: {
    display: "block",
    textAlign: "center",
    marginTop: 20,
    padding: "12px 16px",
    background: "#2563eb",
    color: "#fff",
    borderRadius: 8,
    textDecoration: "none",
    fontWeight: 600,
  },
  dims: {
    textAlign: "center",
    color: "#94a3b8",
    fontSize: 13,
    margin: "12px 0 0",
  },
  proBox: {
    marginTop: 16,
    paddingTop: 16,
    borderTop: "1px solid #e2e8f0",
    textAlign: "center",
  },
  proPitch: { margin: "0 0 10px", fontSize: 14, color: "#475569" },
  proButton: {
    border: "1px solid #2563eb",
    background: "#fff",
    color: "#2563eb",
    padding: "8px 16px",
    borderRadius: 8,
    fontWeight: 600,
    fontSize: 14,
    cursor: "pointer",
  },
  proThanks: { margin: 0, fontSize: 14, color: "#166534", fontWeight: 600 },
  support: {
    marginTop: 28,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
    fontSize: 14,
  },
  supportLink: {
    color: "#2563eb",
    textDecoration: "none",
    fontWeight: 600,
  },
  supportSep: { color: "#cbd5e1" },
  footer: {
    marginTop: 24,
    textAlign: "center",
    color: "#94a3b8",
    fontSize: 13,
  },
  link: { color: "#2563eb" },
};
