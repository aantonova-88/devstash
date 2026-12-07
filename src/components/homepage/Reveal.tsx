"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

interface RevealProps {
  className?: string
  children: React.ReactNode
}

/**
 * Fades its children in when they scroll into view. The server HTML is
 * visible as is: content is only hidden once this has mounted and found it
 * below the fold, so the page reads fine without JS and nothing flashes.
 * State lives in a `data-reveal` attribute ("hidden" | "shown") rather than
 * React state; descendants can react to it with `group-data-[reveal=…]/reveal:`.
 */
export function Reveal({ className, children }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let first = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        const wasFirst = first
        first = false
        if (entry.isIntersecting) {
          // Already on screen at mount: leave it alone rather than replay.
          if (!wasFirst) el.dataset.reveal = "shown"
          observer.disconnect()
        } else if (wasFirst) {
          el.dataset.reveal = "hidden"
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={cn(
        "group/reveal transition-[opacity,translate] duration-700 ease-out data-[reveal=hidden]:translate-y-6 data-[reveal=hidden]:opacity-0",
        className
      )}
    >
      {children}
    </div>
  )
}
