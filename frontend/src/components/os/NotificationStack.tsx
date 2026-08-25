"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { Glass } from "@/components/os/Glass";

export function NotificationStack({
  recommendations,
  error,
  isLoading,
  empty,
  predictionReady,
}: {
  recommendations: string | null;
  error: string | null;
  isLoading: boolean;
  empty: string;
  predictionReady: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const lines = (recommendations ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const spring = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 280, damping: 28, mass: 0.8 };

  const cards: Array<{ key: string; tone: "error" | "load" | "note" | "ready"; body: string }> = [];

  if (error) {
    cards.push({ key: "error", tone: "error", body: error });
  }

  if (isLoading) {
    cards.push({ key: "loading", tone: "load", body: "Synthesizing clinical notes…" });
  }

  if (!isLoading && !error && lines.length > 0) {
    lines.forEach((line, index) => {
      cards.push({ key: `rec-${index}`, tone: "note", body: line });
    });
  } else if (!isLoading && !error && predictionReady) {
    cards.push({ key: "ready", tone: "ready", body: "Optical reading locked. Protocol notes incoming." });
  } else if (!isLoading && !error && cards.length === 0) {
    cards.push({ key: "empty", tone: "note", body: empty });
  }

  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      <AnimatePresence initial={false}>
        {cards.map((card, index) => (
          <motion.div
            key={card.key}
            layout={!reduceMotion}
            initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
            transition={{ ...spring, delay: reduceMotion ? 0 : index * 0.04 }}
          >
            <Glass
              material="ultra"
              className="flex items-start gap-3 rounded-3xl px-4 py-3.5 text-sm leading-relaxed text-ink"
            >
              {card.tone === "error" ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#a33b4a]" aria-hidden />
              ) : card.tone === "load" ? (
                <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-teal" aria-hidden />
              ) : (
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
              )}
              <p>{card.body}</p>
            </Glass>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
