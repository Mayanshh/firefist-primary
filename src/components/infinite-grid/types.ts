export interface ProjectItem {
  id: string;
  code: string; // fallback code, e.g. "N°044" (tiles use their own running number)
  title: string;
  client: string; // e.g. "VERA"
  slug: string;
  image: string;
  alt: string;
  aspectClass?: string;
}

export interface GridConfig {
  columns: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
  gapX: number;
  gapY: number;
  scrollDamping: number; // 0.06 - 0.16 (lower = heavier inertia)
  cursorParallaxStrength: number; // px offset at edge of screen
  dragMultiplier: number;
  wheelMultiplier: number;
}

export interface HudNavItem {
  label: string;
  href: string;
  active?: boolean;
}
