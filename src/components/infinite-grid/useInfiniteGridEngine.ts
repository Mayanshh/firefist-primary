"use client";

import { useCallback, useEffect, useRef } from "react";
import type { GridConfig } from "./types";

interface EngineArgs {
  containerRef: React.RefObject<HTMLElement | null>;
  tileRefs: React.MutableRefObject<(HTMLElement | null)[]>;
  cursorRef: React.RefObject<HTMLElement | null>;
  labelRef: React.RefObject<HTMLElement | null>;
  /** Called ~20x/sec while moving and once on rest. Must NOT set React state. */
  onTelemetry: (x: number, y: number, speed: number) => void;
  config: GridConfig;
}

/**
 * Zero-React-render animation engine.
 *  - all motion state lives in refs / closure variables
 *  - one rAF loop that sleeps completely when nothing is moving
 *  - frame-rate independent damping (identical feel at 60 / 120 / 144 Hz)
 *  - layout is measured once (ResizeObserver), never inside the frame
 *  - off-screen tiles are hidden and skipped
 *  - cursor, HUD readouts and the hover label are written straight to the DOM
 */
export function useInfiniteGridEngine({
  containerRef,
  tileRefs,
  cursorRef,
  labelRef,
  onTelemetry,
  config,
}: EngineArgs) {
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });
  const prev = useRef({ x: 0, y: 0 });
  const pointerNorm = useRef({ x: 0, y: 0 });
  const smoothPointer = useRef({ x: 0, y: 0 });
  const drag = useRef({ active: false, startX: 0, startY: 0, lastX: 0, lastY: 0, moved: false });
  const hovering = useRef(false);
  const wake = useRef<() => void>(() => {});

  const telemetryCb = useRef(onTelemetry);
  telemetryCb.current = onTelemetry;

  const syncLabel = useCallback(() => {
    const el = labelRef.current;
    if (el) el.style.opacity = hovering.current && !drag.current.active ? "1" : "0";
  }, [labelRef]);

  const setHovering = useCallback(
    (value: boolean) => {
      hovering.current = value;
      syncLabel();
    },
    [syncLabel]
  );

  const wasDragged = useCallback(() => drag.current.moved, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const { columns, rows, cellWidth, cellHeight, gapX, gapY, scrollDamping } = config;
    const stepW = cellWidth + gapX;
    const stepH = cellHeight + gapY;
    const worldW = columns * stepW;
    const worldH = rows * stepH;
    const halfW = worldW / 2;
    const halfH = worldH / 2;

    // Cached tile list (no per-frame ref lookups / array growth)
    const count = columns * rows;
    const tiles: { el: HTMLElement; bx: number; by: number; vis: boolean }[] = [];
    for (let i = 0; i < count; i++) {
      const t = tileRefs.current[i];
      if (t) tiles.push({ el: t, bx: (i % columns) * stepW, by: Math.floor(i / columns) * stepH, vis: true });
    }

    // Layout is measured once, not per frame / per pointer event
    let vw = el.clientWidth || window.innerWidth;
    let vh = el.clientHeight || window.innerHeight;
    let rect = el.getBoundingClientRect();
    const ro = new ResizeObserver(() => {
      vw = el.clientWidth;
      vh = el.clientHeight;
      rect = el.getBoundingClientRect();
      wake.current();
    });
    ro.observe(el);

    const wrap = (v: number, span: number) => ((v % span) + span) % span;

    let raf = 0;
    let running = false;
    let last = 0;
    let frame = 0;

    const render = (vx: number, vy: number) => {
      const px = -smoothPointer.current.x * config.cursorParallaxStrength;
      const py = -smoothPointer.current.y * config.cursorParallaxStrength;
      const centerX = vw * 0.5 - cellWidth * 0.5;
      const centerY = vh * 0.5 - cellHeight * 0.5;
      const lagX = -vx * 0.25;
      const lagY = -vy * 0.25;
      const cx = current.current.x;
      const cy = current.current.y;

      for (let i = 0; i < tiles.length; i++) {
        const t = tiles[i];
        const wx = wrap(t.bx - cx - centerX + halfW, worldW) - halfW + centerX;
        const wy = wrap(t.by - cy - centerY + halfH, worldH) - halfH + centerY;
        const x = Math.round(wx + lagX + px);
        const y = Math.round(wy + lagY + py);

        const vis = x > -cellWidth && x < vw && y > -cellHeight && y < vh;
        if (vis !== t.vis) {
          t.vis = vis;
          t.el.style.visibility = vis ? "visible" : "hidden";
        }
        if (vis) t.el.style.transform = `translate3d(${x}px,${y}px,0)`;
      }
    };

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      const f = dt * 60; // 1 at 60 Hz

      const k = 1 - Math.pow(1 - scrollDamping, f);
      const kp = 1 - Math.pow(0.92, f);

      const tx = target.current.x;
      const ty = target.current.y;
      current.current.x += (tx - current.current.x) * k;
      current.current.y += (ty - current.current.y) * k;
      smoothPointer.current.x += (pointerNorm.current.x - smoothPointer.current.x) * kp;
      smoothPointer.current.y += (pointerNorm.current.y - smoothPointer.current.y) * kp;

      const settled =
        Math.abs(tx - current.current.x) < 0.05 &&
        Math.abs(ty - current.current.y) < 0.05 &&
        Math.abs(pointerNorm.current.x - smoothPointer.current.x) < 0.0005 &&
        Math.abs(pointerNorm.current.y - smoothPointer.current.y) < 0.0005;

      let vx = (current.current.x - prev.current.x) / f;
      let vy = (current.current.y - prev.current.y) / f;

      if (settled) {
        current.current.x = tx;
        current.current.y = ty;
        smoothPointer.current.x = pointerNorm.current.x;
        smoothPointer.current.y = pointerNorm.current.y;
        vx = 0;
        vy = 0;
      }
      prev.current.x = current.current.x;
      prev.current.y = current.current.y;

      render(vx, vy);

      frame++;
      if (settled || frame % 3 === 0) {
        telemetryCb.current(current.current.x, current.current.y, Math.hypot(vx, vy));
      }

      if (settled) {
        running = false; // sleep until the next input
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    wake.current = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };

    // ---- input (native listeners; no React synthetic overhead) ----
    const moveCursor = (e: PointerEvent) => {
      const c = cursorRef.current;
      if (!c) return;
      if (e.pointerType === "touch") {
        c.style.opacity = "0";
        return;
      }
      const inside =
        e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      c.style.opacity = inside ? "1" : "0";
      c.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      drag.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: false,
      };
      syncLabel();
      moveCursor(e);
      wake.current();
    };

    const onPointerMove = (e: PointerEvent) => {
      moveCursor(e);

      pointerNorm.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNorm.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;

      const d = drag.current;
      if (d.active) {
        const dx = e.clientX - d.lastX;
        const dy = e.clientY - d.lastY;
        d.lastX = e.clientX;
        d.lastY = e.clientY;
        if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 5) d.moved = true;
        target.current.x -= dx * config.dragMultiplier;
        target.current.y -= dy * config.dragMultiplier;
      }
      wake.current();
    };

    const endDrag = () => {
      if (!drag.current.active) return;
      drag.current.active = false;
      syncLabel();
      wake.current();
    };

    const onLeaveWindow = () => {
      pointerNorm.current.x = 0;
      pointerNorm.current.y = 0;
      if (cursorRef.current) cursorRef.current.style.opacity = "0";
      hovering.current = false;
      syncLabel();
      wake.current();
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dX = e.shiftKey && e.deltaY !== 0 ? e.deltaY : e.deltaX;
      const dY = e.shiftKey && e.deltaY !== 0 ? 0 : e.deltaY;
      // deltaMode 1 = lines (Firefox) -> normalise to pixels
      const m = e.deltaMode === 1 ? 16 : 1;
      target.current.x += dX * m * config.wheelMultiplier;
      target.current.y += dY * m * config.wheelMultiplier;
      wake.current();
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("wheel", onWheel, { passive: false });
    // window-level so a fast drag that leaves the section keeps working
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    document.documentElement.addEventListener("pointerleave", onLeaveWindow);
    window.addEventListener("blur", endDrag);

    wake.current(); // initial paint of tile positions

    return () => {
      cancelAnimationFrame(raf);
      running = false;
      ro.disconnect();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
      window.removeEventListener("blur", endDrag);
    };
  }, [containerRef, tileRefs, cursorRef, config, syncLabel]);

  return { wasDragged, setHovering };
}
