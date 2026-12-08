/**
 * Physics for the homepage's floating "chaos" icons: drift, wall bounce,
 * pointer repulsion, pairwise separation and a bounded wobble. Pure and
 * DOM-free so the animation loop in `ChaosIcons` only reads and writes styles.
 */

export interface ChaosBody {
  x: number
  y: number
  w: number
  h: number
  vx: number
  vy: number
  rot: number
  spin: number
  phase: number
}

export interface Bounds {
  width: number
  height: number
}

export interface Pointer {
  x: number
  y: number
}

export const CHAOS = {
  REPEL_RADIUS: 110,
  REPEL_FORCE: 0.9,
  MAX_SPEED: 3.2,
  BASE_SPEED: 0.6,
  FRICTION: 0.97,
  SEPARATION: 70,
  SEPARATION_FORCE: 0.08,
  /**
   * Room an icon needs on each side beyond its upright box, because it is drawn
   * tilted by up to MAX_ROTATION and pulsed up to PULSE_AMOUNT larger. For a
   * 64x64 icon at 12 degrees and 1.06x that is about 8px; 9 leaves a margin.
   */
  EDGE_PAD: 9,
  /** Space kept between two icons' upright boxes, label included: both pads plus a little air. */
  GAP: 22,
  RESOLVE_PASSES: 4,
  MAX_ROTATION: 12,
  PULSE_AMOUNT: 0.06,
  PULSE_PERIOD_MS: 900,
} as const

/** A body at the given position with a random drift direction, tilt and phase. */
export function createBody(
  x: number,
  y: number,
  w: number,
  h: number,
  random: () => number = Math.random
): ChaosBody {
  const angle = random() * Math.PI * 2
  return {
    x,
    y,
    w,
    h,
    vx: Math.cos(angle) * CHAOS.BASE_SPEED,
    vy: Math.sin(angle) * CHAOS.BASE_SPEED,
    rot: random() * 30 - 15,
    spin: (random() - 0.5) * 0.4,
    phase: random() * Math.PI * 2,
  }
}

/** Pushes the body away from the pointer, harder the closer it is. */
export function repel(body: ChaosBody, pointer: Pointer): void {
  const dx = body.x + body.w / 2 - pointer.x
  const dy = body.y + body.h / 2 - pointer.y
  const dist = Math.hypot(dx, dy) || 1
  if (dist >= CHAOS.REPEL_RADIUS) return
  const push = ((CHAOS.REPEL_RADIUS - dist) / CHAOS.REPEL_RADIUS) * CHAOS.REPEL_FORCE
  body.vx += (dx / dist) * push
  body.vy += (dy / dist) * push
}

/** Nudges overlapping bodies apart so their labels stay readable. */
export function separate(bodies: ChaosBody[]): void {
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i]
      const b = bodies[j]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.hypot(dx, dy) || 1
      if (dist >= CHAOS.SEPARATION) continue
      const push = ((CHAOS.SEPARATION - dist) / CHAOS.SEPARATION) * CHAOS.SEPARATION_FORCE
      const nx = dx / dist
      const ny = dy / dist
      a.vx -= nx * push
      a.vy -= ny * push
      b.vx += nx * push
      b.vy += ny * push
    }
  }
}

/** Slows a pushed body back towards drift speed (never below it) and caps its speed. */
export function limitSpeed(body: ChaosBody): void {
  if (Math.hypot(body.vx, body.vy) > CHAOS.BASE_SPEED) {
    body.vx *= CHAOS.FRICTION
    body.vy *= CHAOS.FRICTION
  }
  const speed = Math.hypot(body.vx, body.vy)
  if (speed > CHAOS.MAX_SPEED) {
    body.vx = (body.vx / speed) * CHAOS.MAX_SPEED
    body.vy = (body.vy / speed) * CHAOS.MAX_SPEED
  }
}

/** Moves the body and bounces it off the walls, keeping it fully inside. */
export function move(body: ChaosBody, bounds: Bounds): void {
  body.x += body.vx
  body.y += body.vy

  const maxX = Math.max(0, bounds.width - body.w)
  const maxY = Math.max(0, bounds.height - body.h)
  if (body.x < 0) {
    body.x = 0
    body.vx = Math.abs(body.vx)
  } else if (body.x > maxX) {
    body.x = maxX
    body.vx = -Math.abs(body.vx)
  }
  if (body.y < 0) {
    body.y = 0
    body.vy = Math.abs(body.vy)
  } else if (body.y > maxY) {
    body.y = maxY
    body.vy = -Math.abs(body.vy)
  }

  body.rot += body.spin
  if (Math.abs(body.rot) > CHAOS.MAX_ROTATION) {
    body.rot = Math.sign(body.rot) * CHAOS.MAX_ROTATION
    body.spin = -body.spin
  }
}

/** Keeps the body's box inside the bounds without touching its velocity. */
function clampToBounds(body: ChaosBody, bounds: Bounds): void {
  body.x = Math.min(Math.max(0, body.x), Math.max(0, bounds.width - body.w))
  body.y = Math.min(Math.max(0, body.y), Math.max(0, bounds.height - body.h))
}

/** Moves one pair apart (plus `CHAOS.GAP`) along the axis that needs the smaller move, half each. */
function pushApart(a: ChaosBody, b: ChaosBody): void {
  const dx = b.x + b.w / 2 - (a.x + a.w / 2)
  const dy = b.y + b.h / 2 - (a.y + a.h / 2)
  const overlapX = (a.w + b.w) / 2 + CHAOS.GAP - Math.abs(dx)
  const overlapY = (a.h + b.h) / 2 + CHAOS.GAP - Math.abs(dy)
  if (overlapX <= 0 || overlapY <= 0) return
  if (overlapX < overlapY) {
    const shift = (Math.sign(dx) || 1) * (overlapX / 2)
    a.x -= shift
    b.x += shift
  } else {
    const shift = (Math.sign(dy) || 1) * (overlapY / 2)
    a.y -= shift
    b.y += shift
  }
}

/**
 * Moves overlapping boxes apart and back inside the bounds. `separate` only
 * nudges velocities, which drift can overpower, so this is what stops one icon
 * covering another's label. One pass can push a box into a third one or a wall
 * pushes it back, so the pass repeats `CHAOS.RESOLVE_PASSES` times.
 */
export function resolveOverlaps(bodies: ChaosBody[], bounds: Bounds): void {
  for (let pass = 0; pass < CHAOS.RESOLVE_PASSES; pass++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) pushApart(bodies[i], bodies[j])
    }
    for (const body of bodies) clampToBounds(body, bounds)
  }
}

/**
 * How far a body's drawn box reaches beyond its upright box on each side, at
 * full tilt (MAX_ROTATION) and full pulse. `EDGE_PAD` must cover this for the
 * largest icon.
 */
export function tiltReach(w: number, h: number): { x: number; y: number } {
  const rad = (CHAOS.MAX_ROTATION * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const scale = 1 + CHAOS.PULSE_AMOUNT
  return {
    x: ((w * cos + h * sin) * scale - w) / 2,
    y: ((w * sin + h * cos) * scale - h) / 2,
  }
}

/** Advances every body by one frame. */
export function stepBodies(bodies: ChaosBody[], bounds: Bounds, pointer: Pointer | null): void {
  separate(bodies)
  for (const body of bodies) {
    if (pointer) repel(body, pointer)
    limitSpeed(body)
    move(body, bounds)
  }
  resolveOverlaps(bodies, bounds)
}

/** Scale for the gentle size pulse at a given time. */
export function pulseScale(body: ChaosBody, timeMs: number): number {
  return 1 + Math.sin(timeMs / CHAOS.PULSE_PERIOD_MS + body.phase) * CHAOS.PULSE_AMOUNT
}
