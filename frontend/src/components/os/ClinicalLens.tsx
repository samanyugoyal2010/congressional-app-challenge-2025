"use client";

import clsx from "clsx";
import Image from "next/image";
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

const TINT: Record<"benign" | "suspicious" | "malignant", string> = {
  benign: "186 28% 46%",
  suspicious: "36 72% 48%",
  malignant: "352 62% 48%",
};

export function ClinicalLens({
  previewUrl,
  cameraStream,
  severity,
  confidence,
  isLoading,
  children,
}: {
  previewUrl: string | null;
  cameraStream: MediaStream | null;
  severity: "benign" | "suspicious" | "malignant" | null;
  confidence: number;
  isLoading: boolean;
  children?: ReactNode;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const clamped = Math.min(1, Math.max(0, confidence));
  const tint = severity ? TINT[severity] : "186 28% 46%";
  const percent = Math.round(clamped * 100);
  const circumference = 2 * Math.PI * 46;

  const status = useMemo(() => {
    if (isLoading) return "Scanning optical field";
    if (previewUrl) return "Still frame locked";
    if (cameraStream) return "Live optical path";
    return "Awaiting specimen";
  }, [cameraStream, isLoading, previewUrl]);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    node.srcObject = cameraStream;
    if (cameraStream) {
      void node.play().catch(() => undefined);
    }
    return () => {
      node.srcObject = null;
    };
  }, [cameraStream]);

  return (
    <div
      className={clsx("ds-lens", isLoading && "is-loading")}
      style={
        {
          "--lens-tint": tint,
          "--lens-confidence": String(clamped),
        } as CSSProperties
      }
    >
      <svg
        className="ds-lens__ring"
        viewBox="0 0 100 100"
        role="meter"
        aria-label="Model confidence"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={clamped > 0 ? `${percent} percent` : "No reading"}
      >
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke="rgba(40, 32, 24, 0.1)"
          strokeWidth="1.6"
        />
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke={`hsl(${tint})`}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          opacity={clamped > 0 ? 0.95 : 0.28}
        />
      </svg>
      <div className="ds-glass ds-glass--lens ds-lens__well">
        {previewUrl ? (
          <Image
            src={previewUrl}
            alt="Uploaded lesion preview"
            fill
            unoptimized
            className="ds-lens__media object-cover"
          />
        ) : cameraStream ? (
          <video
            ref={videoRef}
            className="ds-lens__media [transform:scaleX(-1)]"
            muted
            playsInline
            autoPlay
          />
        ) : (
          <div className="ds-lens__empty">
            {children ? null : <span className="ds-mono tracking-[0.28em]">○ empty well</span>}
          </div>
        )}
        <p className="ds-lens__engrave">PHI on-device · HIPAA-ready · {status}</p>
        {children ? (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center px-8">
            <div className="pointer-events-auto">{children}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
