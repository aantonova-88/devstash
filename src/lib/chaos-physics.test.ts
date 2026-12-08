import { describe, expect, it } from "vitest"
import {
  CHAOS,
  createBody,
  limitSpeed,
  move,
  pulseScale,
  repel,
  resolveOverlaps,
  separate,
  stepBodies,
  tiltReach,
  type ChaosBody,
} from "./chaos-physics"

function body(overrides: Partial<ChaosBody> = {}): ChaosBody {
  return { x: 100, y: 100, w: 20, h: 20, vx: 0, vy: 0, rot: 0, spin: 0, phase: 0, ...overrides }
}

const BOUNDS = { width: 300, height: 200 }

describe("createBody", () => {
  it("drifts at base speed with a bounded tilt", () => {
    const b = createBody(10, 20, 64, 60, () => 0.25)
    expect(b).toMatchObject({ x: 10, y: 20, w: 64, h: 60 })
    expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(CHAOS.BASE_SPEED)
    expect(Math.abs(b.rot)).toBeLessThanOrEqual(15)
  })

  it("covers the full range of random inputs", () => {
    for (const r of [0, 0.5, 0.999]) {
      const b = createBody(0, 0, 1, 1, () => r)
      expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(CHAOS.BASE_SPEED)
      expect(Math.abs(b.rot)).toBeLessThanOrEqual(15)
      expect(Math.abs(b.spin)).toBeLessThanOrEqual(0.2)
    }
  })
})

describe("repel", () => {
  it("pushes a body away from a nearby pointer", () => {
    const b = body() // centre at 110, 110
    repel(b, { x: 90, y: 110 })
    expect(b.vx).toBeGreaterThan(0)
    expect(b.vy).toBeCloseTo(0)
  })

  it("pushes harder the closer the pointer is", () => {
    const near = body()
    const far = body()
    repel(near, { x: 100, y: 110 })
    repel(far, { x: 30, y: 110 })
    expect(near.vx).toBeGreaterThan(far.vx)
  })

  it("ignores a pointer at or beyond the repel radius", () => {
    const b = body()
    repel(b, { x: 110 - CHAOS.REPEL_RADIUS, y: 110 })
    expect(b.vx).toBe(0)
    expect(b.vy).toBe(0)
  })

  it("does not produce NaN when the pointer is exactly on the centre", () => {
    const b = body()
    repel(b, { x: 110, y: 110 })
    expect(Number.isNaN(b.vx)).toBe(false)
    expect(Number.isNaN(b.vy)).toBe(false)
  })
})

describe("separate", () => {
  it("pushes close bodies apart symmetrically", () => {
    const a = body({ x: 100 })
    const b = body({ x: 120 })
    separate([a, b])
    expect(a.vx).toBeLessThan(0)
    expect(b.vx).toBeGreaterThan(0)
    expect(a.vx).toBeCloseTo(-b.vx)
  })

  it("leaves bodies at least the separation distance apart alone", () => {
    const a = body({ x: 0 })
    const b = body({ x: CHAOS.SEPARATION })
    separate([a, b])
    expect(a.vx).toBe(0)
    expect(b.vx).toBe(0)
  })
})

describe("tiltReach", () => {
  it("reaches beyond the upright box when tilted and pulsed", () => {
    const r = tiltReach(64, 64)
    expect(r.x).toBeGreaterThan(0)
    expect(r.y).toBeGreaterThan(0)
  })

  it("is covered by EDGE_PAD for the largest (64px) icon", () => {
    const r = tiltReach(64, 64)
    expect(CHAOS.EDGE_PAD).toBeGreaterThanOrEqual(r.x)
    expect(CHAOS.EDGE_PAD).toBeGreaterThanOrEqual(r.y)
  })

  it("leaves room between two icons: GAP covers both reaches", () => {
    const r = tiltReach(64, 64)
    expect(CHAOS.GAP).toBeGreaterThanOrEqual(2 * Math.max(r.x, r.y))
  })
})

describe("resolveOverlaps", () => {
  const WIDE = { width: 1000, height: 1000 }

  it("moves overlapping boxes apart by the gap along the shorter axis", () => {
    const a = body({ x: 100, y: 100 })
    const b = body({ x: 110, y: 102 })
    resolveOverlaps([a, b], WIDE)
    expect(b.x - a.x).toBeCloseTo(a.w + CHAOS.GAP)
    expect(a.y).toBe(100)
    expect(b.y).toBe(102)
    expect(a.x + b.x).toBeCloseTo(210)
  })

  it("separates vertically when that is the shorter move", () => {
    const a = body({ x: 100, y: 100 })
    const b = body({ x: 102, y: 110 })
    resolveOverlaps([a, b], WIDE)
    expect(b.y - a.y).toBeCloseTo(a.h + CHAOS.GAP)
    expect(a.x).toBe(100)
  })

  it("splits boxes at exactly the same spot", () => {
    const a = body()
    const b = body()
    resolveOverlaps([a, b], WIDE)
    expect(Math.abs(b.x - a.x) + Math.abs(b.y - a.y)).toBeCloseTo(a.w + CHAOS.GAP)
  })

  it("leaves boxes at least the gap apart alone", () => {
    const a = body({ x: 100 })
    const b = body({ x: 100 + 20 + CHAOS.GAP })
    resolveOverlaps([a, b], WIDE)
    expect(a.x).toBe(100)
    expect(b.x).toBe(100 + 20 + CHAOS.GAP)
  })

  it("keeps the boxes inside the bounds", () => {
    const a = body({ x: 0, y: 0 })
    const b = body({ x: 5, y: 1 })
    resolveOverlaps([a, b], BOUNDS)
    expect(a.x).toBeGreaterThanOrEqual(0)
    expect(b.x).toBeGreaterThanOrEqual(0)
  })
})

describe("limitSpeed", () => {
  it("caps the speed at the maximum", () => {
    const b = body({ vx: 30, vy: 40 })
    limitSpeed(b)
    expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(CHAOS.MAX_SPEED)
  })

  it("applies friction above drift speed", () => {
    const b = body({ vx: 2 })
    limitSpeed(b)
    expect(b.vx).toBeCloseTo(2 * CHAOS.FRICTION)
  })

  it("never slows a body below drift speed", () => {
    const b = body({ vx: CHAOS.BASE_SPEED })
    limitSpeed(b)
    expect(b.vx).toBe(CHAOS.BASE_SPEED)
  })
})

describe("move", () => {
  it("moves by the velocity", () => {
    const b = body({ vx: 1, vy: -2 })
    move(b, BOUNDS)
    expect(b).toMatchObject({ x: 101, y: 98 })
  })

  it("bounces off the left and top walls", () => {
    const b = body({ x: 0, y: 0, vx: -1, vy: -1 })
    move(b, BOUNDS)
    expect(b).toMatchObject({ x: 0, y: 0, vx: 1, vy: 1 })
  })

  it("bounces off the right and bottom walls, keeping the body inside", () => {
    const b = body({ x: 280, y: 180, vx: 2, vy: 2 })
    move(b, BOUNDS)
    expect(b).toMatchObject({ x: 280, y: 180, vx: -2, vy: -2 })
  })

  it("pins a body to the origin when the bounds are smaller than it", () => {
    const b = body({ x: 5, y: 5, vx: 1, vy: 1 })
    move(b, { width: 10, height: 10 })
    expect(b.x).toBe(0)
    expect(b.y).toBe(0)
  })

  it("keeps the rotation within the limit and reverses the spin", () => {
    const b = body({ rot: CHAOS.MAX_ROTATION - 0.1, spin: 0.5 })
    move(b, BOUNDS)
    expect(b.rot).toBe(CHAOS.MAX_ROTATION)
    expect(b.spin).toBe(-0.5)

    const c = body({ rot: -CHAOS.MAX_ROTATION + 0.1, spin: -0.5 })
    move(c, BOUNDS)
    expect(c.rot).toBe(-CHAOS.MAX_ROTATION)
    expect(c.spin).toBe(0.5)
  })
})

describe("stepBodies", () => {
  it("keeps every body inside the bounds over many frames", () => {
    let seed = 1
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const bodies = Array.from({ length: 8 }, (_, i) =>
      createBody((i % 4) * 60, Math.floor(i / 4) * 80, 64, 60, random)
    )
    for (let frame = 0; frame < 2000; frame++) {
      stepBodies(bodies, BOUNDS, frame % 3 === 0 ? { x: 150, y: 100 } : null)
      for (const b of bodies) {
        expect(b.x).toBeGreaterThanOrEqual(0)
        expect(b.y).toBeGreaterThanOrEqual(0)
        expect(b.x).toBeLessThanOrEqual(BOUNDS.width - b.w)
        expect(b.y).toBeLessThanOrEqual(BOUNDS.height - b.h)
        expect(Math.hypot(b.vx, b.vy)).toBeLessThanOrEqual(CHAOS.MAX_SPEED + 1e-9)
        expect(Math.abs(b.rot)).toBeLessThanOrEqual(CHAOS.MAX_ROTATION)
      }
    }
  })

  // Frames and icon sizes measured at 1280px, 768px and 375px, minus EDGE_PAD
  // on each side as ChaosIcons passes them. Icons are 56px in frames under 384px.
  it.each([
    { frame: "1280px", w: 64, h: 64, width: 502 - 2 * CHAOS.EDGE_PAD, height: 318 - 2 * CHAOS.EDGE_PAD },
    { frame: "768px", w: 56, h: 56, width: 305 - 2 * CHAOS.EDGE_PAD, height: 318 - 2 * CHAOS.EDGE_PAD },
    { frame: "375px", w: 56, h: 56, width: 341 - 2 * CHAOS.EDGE_PAD, height: 278 - 2 * CHAOS.EDGE_PAD },
  ])("keeps tilted icons from overlapping in the $frame frame", ({ w, h, ...hero }) => {
    let seed = 7
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const bodies = Array.from({ length: 8 }, (_, i) =>
      createBody(((i % 4) * hero.width) / 4, (Math.floor(i / 4) * hero.height) / 2, w, h, random)
    )
    const reach = tiltReach(w, h)
    let overlaps = 0
    for (let frame = 0; frame < 2000; frame++) {
      stepBodies(bodies, hero, frame % 5 === 0 ? { x: 280, y: 160 } : null)
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i]
          const b = bodies[j]
          // Compare the boxes as drawn: tilted and pulsed, they reach further.
          if (Math.abs(a.x - b.x) < a.w + 2 * reach.x && Math.abs(a.y - b.y) < a.h + 2 * reach.y) {
            overlaps++
          }
        }
      }
    }
    expect(overlaps).toBe(0)
  })

  it("only repels when there is a pointer", () => {
    const a = body({ vx: 0.1 })
    const b = body({ vx: 0.1 })
    stepBodies([a], BOUNDS, null)
    stepBodies([b], BOUNDS, { x: 90, y: 110 })
    expect(b.x).toBeGreaterThan(a.x)
  })
})

describe("pulseScale", () => {
  it("stays within the pulse amount around 1", () => {
    for (let t = 0; t < 10000; t += 137) {
      const s = pulseScale(body({ phase: 1 }), t)
      expect(s).toBeGreaterThanOrEqual(1 - CHAOS.PULSE_AMOUNT)
      expect(s).toBeLessThanOrEqual(1 + CHAOS.PULSE_AMOUNT)
    }
  })
})
