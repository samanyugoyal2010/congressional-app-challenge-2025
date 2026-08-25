"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import clsx from "clsx";
import { Glass } from "@/components/os/Glass";

export function Accordion({
  items,
}: {
  items: { id: string; title: string; children: ReactNode }[];
}) {
  const [open, setOpen] = useState<string[]>([]);

  const toggle = (id: string) => {
    setOpen((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => {
        const expanded = open.includes(item.id);
        const panelId = `${item.id}-panel`;
        const buttonId = `${item.id}-trigger`;
        return (
          <Glass key={item.id} material="regular" className="overflow-hidden rounded-3xl">
            <h3 className="m-0">
              <button
                id={buttonId}
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base text-ink"
              >
                <span>{item.title}</span>
                <ChevronDown
                  className={clsx("h-4 w-4 shrink-0 text-ink-muted transition-transform", expanded && "rotate-180")}
                  aria-hidden
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!expanded}
              className="px-5 pb-5 text-sm leading-relaxed text-ink-muted"
            >
              {item.children}
            </div>
          </Glass>
        );
      })}
    </div>
  );
}
