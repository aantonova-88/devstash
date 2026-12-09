import { LogoMark } from "@/components/brand/LogoMark"
import { MINI_CARD_COLORS, MINI_NAV_COLORS, typeColorVar } from "./content"

/** A simplified, decorative picture of the dashboard. */
export function MiniDashboard() {
  return (
    <div
      role="img"
      aria-label="DevStash dashboard preview with a sidebar of item types and a grid of item cards"
      className="grid h-70 grid-cols-[30%_1fr] overflow-hidden rounded-[14px] border border-white/18 bg-background shadow-[0_20px_50px_rgb(0_0_0/0.45),0_0_0_1px_rgb(139_92_246/0.08)] md:h-80"
    >
      <div className="flex flex-col gap-2.25 border-r border-border bg-card px-3 py-3.5">
        <LogoMark className="mb-1.5 size-4.5 rounded-[5px] text-[8px]" />
        {MINI_NAV_COLORS.map((color) => (
          <div
            key={color}
            style={{ "--c": typeColorVar(color) } as React.CSSProperties}
            className="flex items-center gap-2"
          >
            <i className="size-2.25 shrink-0 rounded-[3px] bg-(--c)" />
            <b className="h-1.5 w-[70%] rounded-[3px] bg-muted" />
          </div>
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-3 p-3.5">
        <div className="h-5.5 rounded-md border border-border bg-card" />
        <div className="grid flex-1 grid-cols-2 gap-2.5">
          {MINI_CARD_COLORS.map((color) => (
            <div
              key={color}
              style={{ "--c": typeColorVar(color) } as React.CSSProperties}
              className="flex flex-col gap-1.5 rounded-lg border border-t-3 border-border border-t-(--c) bg-card p-2.5 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <b className="h-1.75 w-[60%] rounded-[3px] bg-(--c)/55" />
              <span className="h-1.25 rounded-[3px] bg-muted" />
              <span className="h-1.25 w-3/4 rounded-[3px] bg-muted" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
