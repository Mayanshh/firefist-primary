import { InfiniteProjectGrid } from "@/components/infinite-grid/InfiniteProjectGrid";
import { SAMPLE_PROJECTS } from "@/components/infinite-grid/data";

export default function Home() {
  return (
    <main className="min-h-screen w-full bg-white text-ink">
      <InfiniteProjectGrid
        projects={SAMPLE_PROJECTS}
        brandName="FIREFIST"
        tagline={
          "WE SHAPE BRANDS, IDENTITIES & DIGITAL WORLDS.\nBRANDING · ART DIRECTION · DIGITAL DESIGN\nSTUDIO → WORLDWIDE"
        }
        config={{
          scrollDamping: 0.085,
          cursorParallaxStrength: 22,
        }}
      />
    </main>
  );
}
