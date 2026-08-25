"use client";

import clsx from "clsx";
import type { ReactNode } from "react";
import { usePointerCssVars } from "@/hooks/usePointerCssVars";

export function OsStage({
  children,
  stage = "day",
  className,
}: {
  children?: ReactNode;
  stage?: "day" | "dusk";
  className?: string;
}) {
  usePointerCssVars();

  return (
    <div className={clsx("ds-canvas ds-subsurface", className)} data-stage={stage}>
      {children}
    </div>
  );
}
