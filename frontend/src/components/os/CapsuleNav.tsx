"use client";

import clsx from "clsx";
import { useEffect, useState } from "react";
import { Glass } from "@/components/os/Glass";

export const NAV_ITEMS = [
  { id: "capture", label: "Capture" },
  { id: "insights", label: "Insights" },
  { id: "protocol", label: "Protocol" },
  { id: "faq", label: "FAQ" },
] as const;

type NavId = (typeof NAV_ITEMS)[number]["id"];

export function CapsuleNav() {
  const [active, setActive] = useState<NavId>("capture");

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (node): node is HTMLElement => node !== null,
    );

    if (sections.length === 0) {
      return;
    }

    const ratios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }

        let next: NavId = "capture";
        let best = -1;
        for (const item of NAV_ITEMS) {
          const ratio = ratios.get(item.id) ?? 0;
          if (ratio > best) {
            best = ratio;
            next = item.id;
          }
        }
        setActive(next);
      },
      {
        root: null,
        threshold: [0.15, 0.35, 0.55, 0.75],
        rootMargin: "-18% 0px -48% 0px",
      },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="ds-capsule-nav">
      <a
        href="#capture"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-porcelain focus:px-4 focus:py-2 focus:text-sm focus:text-ink"
      >
        Skip to capture
      </a>
      <Glass
        as="nav"
        material="ultra"
        aria-label="Sections"
        className="flex items-center gap-1 rounded-full px-2 py-1.5 sm:px-2.5"
      >
        {NAV_ITEMS.map((item) => {
          const isCurrent = active === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={isCurrent ? "true" : undefined}
              className={clsx(
                "inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-sm tracking-wide transition-colors",
                isCurrent ? "bg-ink text-porcelain" : "text-ink-muted hover:text-ink",
              )}
            >
              {item.label}
            </a>
          );
        })}
      </Glass>
    </div>
  );
}
