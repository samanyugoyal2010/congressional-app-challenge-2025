"use client";

import clsx from "clsx";
import type { CSSProperties } from "react";

const TINT: Record<"benign" | "suspicious" | "malignant", string> = {
  benign: "186 28% 46%",
  suspicious: "36 72% 48%",
  malignant: "352 62% 48%",
};

export function LiquidGauge({
  confidence,
  severity,
  label,
}: {
  confidence: number | null;
  severity: "benign" | "suspicious" | "malignant" | null;
  label?: string;
}) {
  const idle = confidence === null || Number.isNaN(confidence);
  const clamped = idle ? 0 : Math.min(1, Math.max(0, confidence));
  const percent = Math.round(clamped * 100);
  const tint = severity ? TINT[severity] : "186 28% 46%";

  return (
    <div className="flex flex-col items-center gap-3">
      {label ? (
        <p className="text-[0.68rem] uppercase tracking-[0.22em] text-ink-muted">{label}</p>
      ) : null}
      <div
        className={clsx("ds-gauge ds-glass ds-glass--clear")}
        style={{ "--lens-tint": tint } as CSSProperties}
        role="meter"
        aria-label={label ?? "Confidence"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={idle ? "No reading" : `${percent} percent`}
      >
        <div className="ds-gauge__liquid" style={{ height: `${percent}%` }}>
          {percent > 6 ? <span className="ds-gauge__meniscus" /> : null}
        </div>
        <div className="ds-gauge__readout ds-display">{idle || percent === 0 ? "—" : `${percent}%`}</div>
      </div>
    </div>
  );
}
