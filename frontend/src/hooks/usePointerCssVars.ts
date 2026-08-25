"use client";

import { useEffect } from "react";

const PARK_X = 0.3;
const PARK_Y = 0.22;

function parkPointer(root: HTMLElement) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  root.style.setProperty("--pointer-x", `${Math.round(width * PARK_X)}px`);
  root.style.setProperty("--pointer-y", `${Math.round(height * PARK_Y)}px`);
  root.style.setProperty("--spot-x", `${PARK_X * 100}%`);
  root.style.setProperty("--spot-y", `${PARK_Y * 100}%`);
}

export function usePointerCssVars() {
  useEffect(() => {
    const root = document.documentElement;
    const finePointer = window.matchMedia("(pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    parkPointer(root);

    if (!finePointer.matches || reduceMotion.matches) {
      return;
    }

    let frame = 0;
    let nextX = widthSafe();
    let nextY = heightSafe();
    let queued = false;

    function widthSafe() {
      return window.innerWidth * PARK_X;
    }

    function heightSafe() {
      return window.innerHeight * PARK_Y;
    }

    const flush = () => {
      frame = 0;
      queued = false;
      const width = window.innerWidth;
      const height = window.innerHeight;
      root.style.setProperty("--pointer-x", `${Math.round(nextX)}px`);
      root.style.setProperty("--pointer-y", `${Math.round(nextY)}px`);
      root.style.setProperty("--spot-x", `${(nextX / width) * 100}%`);
      root.style.setProperty("--spot-y", `${(nextY / height) * 100}%`);
    };

    const onPointerMove = (event: PointerEvent) => {
      nextX = event.clientX;
      nextY = event.clientY;
      if (!queued) {
        queued = true;
        frame = window.requestAnimationFrame(flush);
      }
    };

    const onChange = () => {
      if (!finePointer.matches || reduceMotion.matches) {
        parkPointer(root);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    finePointer.addEventListener("change", onChange);
    reduceMotion.addEventListener("change", onChange);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      finePointer.removeEventListener("change", onChange);
      reduceMotion.removeEventListener("change", onChange);
    };
  }, []);
}
