"use client";

import React, { useEffect, useState } from "react";
import type { HudNavItem } from "./types";

interface GridHudProps {
  brandName: string;
  /** Use "\n" to break the tagline across lines. */
  tagline: string;
  navItems: HudNavItem[];
  /** Written to directly by the engine (no React re-renders while moving) */
  xRef: React.RefObject<HTMLSpanElement | null>;
  yRef: React.RefObject<HTMLSpanElement | null>;
  speedRef: React.RefObject<HTMLSpanElement | null>;
  timeLabel?: string;
  timeZone?: string;
}

function useClock(timeZone: string) {
  const [time, setTime] = useState("--:--");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone,
    });
    const update = () => setTime(fmt.format(new Date()));
    update();
    const id = window.setInterval(update, 10_000);
    return () => window.clearInterval(id);
  }, [timeZone]);
  return time;
}

const dim = "text-white/45";
// Each HUD item blends on its own small box. A single full-screen blended layer
// forces the GPU to blend the whole viewport every frame; these only blend their
// own few hundred pixels. (No wrapper with z-index: that would isolate the blend.)
const blend = "pointer-events-none absolute z-30 font-sans text-white mix-blend-difference";

export function GridHud({
  brandName,
  tagline,
  navItems,
  xRef,
  yRef,
  speedRef,
  timeLabel = "BE",
  timeZone = "Europe/Brussels",
}: GridHudProps) {
  const time = useClock(timeZone);

  return (
    <>
      <span className={`${blend} top-3.5 left-4 text-[20px] leading-none font-bold tracking-[0.01em] uppercase`}>
        {brandName}
      </span>
      <span className={`${blend} top-[55px] left-4 text-[10px] leading-none font-bold tracking-[0.1em] tabular-nums`}>
        <span className={dim}>X</span>
        <span ref={xRef}> &nbsp; +0000.00</span>
      </span>

      <p className={`${blend} top-3.5 right-4 max-w-[26rem] text-right text-[16px] leading-[1.1] font-bold tracking-[0.01em] whitespace-pre-line uppercase`}>
        {tagline}
      </p>
      <span className={`${blend} top-[55px] mt-8 right-4 text-[10px] leading-none font-bold tracking-[0.1em] tabular-nums`}>
        <span className={dim}>Y</span>
        <span ref={yRef}> &nbsp; +0000.00</span>
      </span>

      <div className={`${blend} bottom-5 left-4 hidden flex-col gap-[7px] sm:flex`}>
        <span className="block h-[10px] w-[150px] border-r border-b border-l border-white/50" />
        <span className={`${dim} text-[12px] leading-none font-bold tracking-[-0.03em] uppercase`}>
          100 PX — DRAG TO EXPLORE
        </span>
      </div>

      <div className={`${blend} right-4 bottom-5 hidden text-[12px] leading-none font-bold tracking-[-0.03em] uppercase tabular-nums sm:block`}>
        <span className={dim}>SPEED </span>
        <span ref={speedRef}>00.0</span>
      </div>

      <nav
        aria-label="Grid navigation"
        className="pointer-events-auto absolute bottom-4 left-1/2 z-40 flex h-11 -translate-x-1/2 items-center gap-[22px] rounded-full border border-white/60 bg-white/80 px-[18px] shadow-[0_10px_30px_rgba(0,0,0,0.08)] backdrop-blur-md"
      >
        {navItems.map((item, i) => (
          <a
            key={item.label}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className="relative flex items-center gap-2 font-sans text-[12px] leading-none font-bold tracking-[-0.03em] text-black uppercase"
          >
            <span className="absolute -top-[7px] -left-[9px] text-[6.5px] font-semibold tracking-normal text-black/40 tabular-nums">
              {String(i + 1).padStart(2, "0")}
            </span>
            {item.active && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-black" />}
            {item.label}
          </a>
        ))}
        <span className="font-sans text-[9.5px] leading-none font-bold tracking-[-0.03em] text-black/35 tabular-nums uppercase">
          {timeLabel} {time}
        </span>
      </nav>
    </>
  );
}
