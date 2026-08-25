import clsx from "clsx";
import type { ElementType, HTMLAttributes, ReactNode } from "react";

type GlassMaterial = "regular" | "clear" | "ultra" | "thick" | "lens";

const materialClass: Record<GlassMaterial, string> = {
  regular: "ds-glass",
  clear: "ds-glass ds-glass--clear",
  ultra: "ds-glass ds-glass--ultra",
  thick: "ds-glass ds-glass--thick",
  lens: "ds-glass ds-glass--lens",
};

export function Glass({
  material = "regular",
  className,
  children,
  as: Comp = "div",
  ...rest
}: {
  material?: GlassMaterial;
  className?: string;
  children?: ReactNode;
  as?: ElementType;
} & HTMLAttributes<HTMLElement>) {
  return (
    <Comp className={clsx(materialClass[material], className)} {...rest}>
      {children}
    </Comp>
  );
}
