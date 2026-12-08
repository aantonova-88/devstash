"use client"

import { useEffect, useRef } from "react"
import { CHAOS, createBody, pulseScale, stepBodies, type ChaosBody, type Pointer } from "@/lib/chaos-physics"

interface ChaosIcon {
  label: string
  name: string
  /** Starting position (percent of the box) and tilt, so the icons are scattered without JS. */
  x: number
  y: number
  rot: number
  svg: React.ReactNode
}

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const

/** Simple line drawings, deliberately not the brands' own logos. */
const ICONS: ChaosIcon[] = [
  {
    label: "Notion",
    name: "Notion",
    x: 4,
    y: 8,
    rot: -8,
    svg: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
        <path d="M8.5 16.5v-9l7 9v-9" />
      </>
    ),
  },
  {
    label: "GitHub",
    name: "GitHub",
    x: 28,
    y: 14,
    rot: 10,
    svg: (
      <>
        <circle cx="6" cy="6" r="2.2" />
        <circle cx="6" cy="18" r="2.2" />
        <circle cx="18" cy="8" r="2.2" />
        <path d="M6 8.2v7.6M18 10.2c0 4-6 3-10.5 6.3" />
      </>
    ),
  },
  {
    label: "Slack",
    name: "Slack",
    x: 52,
    y: 6,
    rot: -12,
    svg: <path d="M9 3.5v17M15 3.5v17M3.5 9h17M3.5 15h17" />,
  },
  {
    label: "VS Code",
    name: "VS Code",
    x: 75,
    y: 16,
    rot: 6,
    svg: <path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15" />,
  },
  {
    label: "Tabs",
    name: "Browser tabs",
    x: 6,
    y: 58,
    rot: 12,
    svg: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 9h18M7 5v4M11 5v4" />
      </>
    ),
  },
  {
    label: "Terminal",
    name: "Terminal",
    x: 30,
    y: 64,
    rot: -6,
    svg: <path d="m5 7 5 5-5 5M12 17h7" />,
  },
  {
    label: "notes.txt",
    name: "Text file",
    x: 53,
    y: 56,
    rot: 8,
    svg: <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-10ZM14 3.5v5h5M8.5 13h7M8.5 16.5h5" />,
  },
  {
    label: "Bookmarks",
    name: "Bookmark",
    x: 76,
    y: 62,
    rot: -12,
    svg: <path d="M6.5 3.5h11v17l-5.5-4-5.5 4Z" />,
  },
]

const DESCRIPTION = `Scattered tools: ${ICONS.map((icon) => icon.name).join(", ")}`

export function ChaosIcons() {
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = boxRef.current
    if (!box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    return animate(box)
  }, [])

  return (
    <div
      ref={boxRef}
      role="img"
      aria-label={DESCRIPTION}
      className="@container relative h-70 overflow-hidden rounded-[14px] border border-dashed border-white/18 bg-card bg-[repeating-linear-gradient(-45deg,transparent_0_14px,rgb(255_255_255/0.015)_14px_28px)] md:h-80"
    >
      {ICONS.map((icon) => (
        <div
          key={icon.name}
          data-chaos-icon
          style={
            {
              "--x": `${icon.x}%`,
              "--y": `${icon.y}%`,
              "--r": `${icon.rot}deg`,
            } as React.CSSProperties
          }
          className="absolute top-(--y) left-(--x) flex w-14 flex-col @sm:w-16 items-center gap-1 text-muted-foreground select-none will-change-transform [transform:rotate(var(--r))]"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            className="size-9 rounded-xl border border-white/18 bg-muted p-1.75 text-foreground @sm:size-11 @sm:p-2.25 shadow-[0_6px_18px_rgb(0_0_0/0.35)]"
            {...STROKE}
          >
            {icon.svg}
          </svg>
          <span className="font-mono text-[10px] whitespace-nowrap">{icon.label}</span>
        </div>
      ))}
    </div>
  )
}

/**
 * The physics runs in a box inset by this much on every side, so a tilted,
 * pulsing icon never pokes out of the frame or is clipped by it.
 */
const PAD = CHAOS.EDGE_PAD

/** Starts the animation loop for the icons in `box`; returns a cleanup function. */
function animate(box: HTMLDivElement): () => void {
  const els = Array.from(box.querySelectorAll<HTMLElement>("[data-chaos-icon]"))
  const bodies: ChaosBody[] = els.map((el, i) => {
    const body = createBody(el.offsetLeft - PAD, el.offsetTop - PAD, el.offsetWidth, el.offsetHeight)
    body.rot = ICONS[i].rot
    // From here on the position lives in the transform.
    el.style.left = "0"
    el.style.top = "0"
    return body
  })

  const bounds = { width: box.clientWidth - 2 * PAD, height: box.clientHeight - 2 * PAD }
  let pointer: Pointer | null = null
  let visible = true
  let frame = 0

  const render = (time: number) => {
    els.forEach((el, i) => {
      const b = bodies[i]
      el.style.transform = `translate(${b.x + PAD}px, ${b.y + PAD}px) rotate(${b.rot}deg) scale(${pulseScale(b, time)})`
    })
  }

  const tick = (time: number) => {
    frame = 0
    if (!visible) return
    stepBodies(bodies, bounds, pointer)
    render(time)
    frame = requestAnimationFrame(tick)
  }

  const onPointerMove = (e: PointerEvent) => {
    const rect = box.getBoundingClientRect()
    pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  const onPointerLeave = () => {
    pointer = null
  }
  box.addEventListener("pointermove", onPointerMove)
  box.addEventListener("pointerleave", onPointerLeave)

  const resizeObserver = new ResizeObserver(() => {
    bounds.width = box.clientWidth - 2 * PAD
    bounds.height = box.clientHeight - 2 * PAD
  })
  resizeObserver.observe(box)

  // Only animate while the box is on screen.
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible && !frame) frame = requestAnimationFrame(tick)
  })
  visibilityObserver.observe(box)

  render(performance.now())
  frame = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(frame)
    box.removeEventListener("pointermove", onPointerMove)
    box.removeEventListener("pointerleave", onPointerLeave)
    resizeObserver.disconnect()
    visibilityObserver.disconnect()
    // Hand the position back to the classes, so a remount (Strict Mode) starts from the scatter.
    els.forEach((el) => {
      el.style.left = ""
      el.style.top = ""
      el.style.transform = ""
    })
  }
}
