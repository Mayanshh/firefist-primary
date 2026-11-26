"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import type { ProjectItem } from "./types";
import { pick, seededRandom } from "./utils";

interface ProjectTileProps {
  project: ProjectItem;
  /** Running number of this cell in the grid (1-based) -> "N°068" */
  index: number;
  size: number;
  /** Stable registration callback (index is 0-based slot) */
  register: (slot: number, el: HTMLDivElement | null) => void;
  /** Stable; toggles the cursor label straight in the DOM, no re-render */
  onHover: (hovering: boolean) => void;
  shouldPreventClick: () => boolean;
}

// width / height, plus the "original asset" dimensions shown in the hover caption
const FORMATS = [
  { ratio: 4 / 5, label: "2160×2700" },
  { ratio: 4 / 5, label: "2160×2700" },
  { ratio: 4 / 5, label: "2160×2700" },
  { ratio: 4 / 5, label: "2160×2700" },
  { ratio: 7 / 8, label: "1890×2160" },
  { ratio: 3 / 4, label: "1620×2160" },
  { ratio: 1, label: "1080×1080" },
] as const;

const SERIES_TOTALS = [7, 9, 12, 12, 12] as const;

const GRAY = "text-[#b4b4b4] transition-colors duration-200";

export const ProjectTile = React.memo(function ProjectTile({
  project,
  index,
  size,
  register,
  onHover,
  shouldPreventClick,
}: ProjectTileProps) {
  // Every cell gets its own (deterministic) crop, scale and nudge so the wall
  // feels hand-placed rather than a rigid contact sheet.
  const look = useMemo(() => {
    const format = pick(FORMATS, index * 3 + 1);
    const total = pick(SERIES_TOTALS, index * 5 + 2);
    const current = 1 + Math.floor(seededRandom(index * 7 + 3) * total);
    const scale = 0.84 + seededRandom(index * 11 + 4) * 0.16;

    const maxW = size * 0.557;
    const maxH = size * 0.7;
    // Whole pixels only: fractional inline styles serialize differently on
    // server vs client and trigger hydration warnings.
    const width = Math.round(Math.min(maxW, maxH * format.ratio) * scale);
    const height = Math.round(width / format.ratio);
    const offsetX = Math.round((seededRandom(index * 13 + 5) - 0.5) * size * 0.05);
    const offsetY = Math.round((seededRandom(index * 17 + 6) - 0.5) * size * 0.06);

    return {
      width,
      height,
      left: Math.round(size / 2 - width / 2) + offsetX,
      top: Math.round(size / 2 - height / 2) + offsetY,
      caption: `${String(current).padStart(2, "0")}/${String(total).padStart(2, "0")} — ${format.label}`,
      code: `N°${String(index).padStart(3, "0")}`,
    };
  }, [index, size]);

  return (
    <div
      ref={(el) => register(index - 1, el)}
      style={{ width: size, height: size, willChange: "transform" }}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className="group absolute top-0 left-0 [contain:layout_style] border-r border-b border-black/[0.065] select-none"
    >
      {/* Whole cell is the link, so hovering anywhere in it arms the tile */}
      <Link
        href={project.slug}
        draggable={false}
        aria-label={`${project.title} — ${project.client}`}
        onClick={(e) => {
          if (shouldPreventClick()) e.preventDefault();
        }}
        className="absolute inset-0 z-10 outline-none"
      />

      {/* Image frame, centred in the cell with a per-tile nudge */}
      <div
        className="pointer-events-none absolute"
        style={{
          width: look.width,
          height: look.height,
          left: look.left,
          top: look.top,
        }}
      >
        {/* Label row: code left / client right, sits just above the image */}
        <div className="absolute inset-x-0 bottom-full mb-2 flex items-center justify-between gap-2 font-sans text-[9.5px] leading-none font-semibold tracking-[-0.03em] uppercase">
          <span
            aria-hidden="true"
            className="absolute top-1/2 -left-1 h-[11px] w-px -translate-y-1/2 bg-black opacity-0 transition-opacity duration-150 group-hover:opacity-100"
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 -right-1 h-[11px] w-px -translate-y-1/2 bg-black opacity-0 transition-opacity duration-150 group-hover:opacity-100"
          />
          <span className={`${GRAY} group-hover:text-[#6f6f6f]`}>{look.code}</span>
          <span className={`${GRAY} truncate group-hover:text-black`}>
            {project.client}
          </span>
        </div>

        {/* Image — borderless, never scales */}
        <div className="h-full w-full overflow-hidden bg-[#EEEDEA]">
          <img
            src={project.image}
            alt={project.alt}
            draggable={false}
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>

        {/* Corner dashes, sitting outside the image */}
        {(
          [
            "top-0 -left-5 ",
            "top-0 -right-5 ",
            "bottom-0 -left-5 ",
            "bottom-0 -right-5 ",
          ] as const
        ).map((pos) => (
          <span
            key={pos}
            aria-hidden="true"
            className={`absolute ${pos} h-px w-[13px] bg-black opacity-0 transition-opacity duration-200 group-hover:opacity-100`}
          />
        ))}

        {/* Mid-edge ticks */}
        <span
          aria-hidden="true"
          className="absolute -top-3 left-1/2 h-1.5 w-px bg-black/70 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-3 left-1/2 h-1.5 w-px bg-black/70 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />
        <span
          aria-hidden="true"
          className="absolute top-1/2 -left-3 h-px w-1.5 bg-black/70 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />
        <span
          aria-hidden="true"
          className="absolute top-1/2 -right-3 h-px w-1.5 bg-black/70 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />

        {/* Dimension caption: |——— 08/12 — 2160×2700 ———| */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-full mt-[9px] flex h-3 items-center gap-2 font-sans text-[9px] leading-none font-semibold tracking-[-0.02em] whitespace-nowrap text-[#8a8a8a] uppercase opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        >
          <span className="h-[11px] w-px shrink-0 bg-[#8a8a8a]" />
          <span className="h-px flex-1 bg-[#8a8a8a]" />
          <span>{look.caption}</span>
          <span className="h-px flex-1 bg-[#8a8a8a]" />
          <span className="h-[11px] w-px shrink-0 bg-[#8a8a8a]" />
        </div>
      </div>

      {/* Hairline intersection "+" at the cell's bottom-right corner */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 h-[11px] w-[11px] translate-x-1/2 translate-y-1/2"
      >
        <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-black/25" />
        <span className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-black/25" />
      </span>
    </div>
  );
});
