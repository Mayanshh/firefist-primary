"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ProjectTile } from "./ProjectTile";
import { GridHud } from "./GridHud";
import { useInfiniteGridEngine } from "./useInfiniteGridEngine";
import { DEFAULT_HUD_NAV, SAMPLE_PROJECTS } from "./data";
import type { GridConfig, HudNavItem, ProjectItem } from "./types";
import { formatCoord, formatSpeed } from "./utils";

interface InfiniteProjectGridProps {
  projects?: ProjectItem[];
  brandName?: string;
  /** Use "\n" for line breaks. */
  tagline?: string;
  navItems?: HudNavItem[];
  timeLabel?: string;
  timeZone?: string;
  config?: Partial<GridConfig>;
}

const DEFAULT_CONFIG: GridConfig = {
  columns: 8,
  rows: 6,
  cellWidth: 280,
  cellHeight: 280,
  gapX: 0,
  gapY: 0,
  scrollDamping: 0.085,
  cursorParallaxStrength: 22,
  dragMultiplier: 1.2,
  wheelMultiplier: 1.0,
};

const DEFAULT_TAGLINE =
  "WE SHAPE BRANDS, IDENTITIES & DIGITAL WORLDS.\nBRANDING · ART DIRECTION · DIGITAL DESIGN\nSTUDIO → WORLDWIDE";

export function InfiniteProjectGrid({
  projects = SAMPLE_PROJECTS,
  brandName = "FIREFIST",
  tagline = DEFAULT_TAGLINE,
  navItems = DEFAULT_HUD_NAV,
  timeLabel,
  timeZone,
  config: customConfig,
}: InfiniteProjectGridProps) {
  const customSize = customConfig?.cellWidth;
  const customColumns = customConfig?.columns;
  const customRows = customConfig?.rows;
  const customDamping = customConfig?.scrollDamping;
  const customParallax = customConfig?.cursorParallaxStrength;
  const customDrag = customConfig?.dragMultiplier;
  const customWheel = customConfig?.wheelMultiplier;

  // Server and first client render use the same defaults; real viewport is read after mount.
  const [viewport, setViewport] = useState({
    w: 1536,
    h: 760,
    size: customSize ?? DEFAULT_CONFIG.cellWidth,
  });

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const size =
        w < 640 ? 200 : w < 1024 ? 240 : customSize ?? DEFAULT_CONFIG.cellWidth;
      setViewport({ w, h, size });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [customSize]);

  const config: GridConfig = useMemo(() => {
    // The wrapped world must always be wider/taller than the screen, or you'd see seams.
    const minCols = Math.ceil(viewport.w / viewport.size) + 2;
    const minRows = Math.ceil(viewport.h / viewport.size) + 2;
    return {
      columns: Math.max(customColumns ?? DEFAULT_CONFIG.columns, minCols),
      rows: Math.max(customRows ?? DEFAULT_CONFIG.rows, minRows),
      cellWidth: viewport.size,
      cellHeight: viewport.size,
      gapX: 0,
      gapY: 0,
      scrollDamping: customDamping ?? DEFAULT_CONFIG.scrollDamping,
      cursorParallaxStrength: customParallax ?? DEFAULT_CONFIG.cursorParallaxStrength,
      dragMultiplier: customDrag ?? DEFAULT_CONFIG.dragMultiplier,
      wheelMultiplier: customWheel ?? DEFAULT_CONFIG.wheelMultiplier,
    };
  }, [
    viewport,
    customColumns,
    customRows,
    customDamping,
    customParallax,
    customDrag,
    customWheel,
  ]);

  // Row-major cells; the row offset keeps identical projects from touching.
  const cells = useMemo(() => {
    if (projects.length === 0) return [];
    const out: ProjectItem[] = [];
    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.columns; c++) {
        out.push(projects[(c + r * 2) % projects.length]);
      }
    }
    return out;
  }, [projects, config.columns, config.rows]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const tileRefs = useRef<(HTMLElement | null)[]>([]);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const xRef = useRef<HTMLSpanElement | null>(null);
  const yRef = useRef<HTMLSpanElement | null>(null);
  const speedRef = useRef<HTMLSpanElement | null>(null);

  // HUD numbers are written straight to the DOM — moving never triggers a React render.
  const onTelemetry = useCallback((x: number, y: number, speed: number) => {
    if (xRef.current) xRef.current.textContent = formatCoord(x);
    if (yRef.current) yRef.current.textContent = formatCoord(y);
    if (speedRef.current) speedRef.current.textContent = formatSpeed(speed);
  }, []);

  const { wasDragged, setHovering } = useInfiniteGridEngine({
    containerRef,
    tileRefs,
    cursorRef,
    labelRef,
    onTelemetry,
    config,
  });

  const register = useCallback((slot: number, el: HTMLDivElement | null) => {
    tileRefs.current[slot] = el;
  }, []);

  return (
    <section
      ref={containerRef}
      data-lenis-prevent
      aria-label="Infinite project showcase"
      className="relative isolate h-screen w-full cursor-none touch-none overflow-hidden bg-white select-none"
    >
      <div className="relative h-full w-full">
        {cells.map((project, idx) => (
          <ProjectTile
            key={`${project.id}-slot-${idx}`}
            project={project}
            index={idx + 1}
            size={config.cellWidth}
            register={register}
            onHover={setHovering}
            shouldPreventClick={wasDragged}
          />
        ))}
      </div>

      <GridHud
        brandName={brandName}
        tagline={tagline}
        navItems={navItems}
        xRef={xRef}
        yRef={yRef}
        speedRef={speedRef}
        timeLabel={timeLabel}
        timeZone={timeZone}
      />

      {/* Custom cursor — positioned by the engine, never by React */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-50 opacity-0 mix-blend-difference will-change-transform"
      >
        <span className="absolute top-0 left-0 h-px w-4 -translate-x-1/2 bg-white" />
        <span className="absolute top-0 left-0 h-4 w-px -translate-y-1/2 bg-white" />
        <span
          ref={labelRef}
          className="absolute top-0 left-0 ml-[13px] -translate-y-1/2 font-sans text-[9px] leading-none font-bold tracking-[-0.05em] whitespace-nowrap text-white uppercase opacity-0 transition-opacity duration-150"
        >
          SEE THE PROJECT
        </span>
      </div>
    </section>
  );
}
