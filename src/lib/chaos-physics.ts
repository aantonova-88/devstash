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
  MAX_ROTATION: 18,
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

/** Advances every body by one frame. */
export function stepBodies(bodies: ChaosBody[], bounds: Bounds, pointer: Pointer | null): void {
  separate(bodies)
  for (const body of bodies) {
    if (pointer) repel(body, pointer)
    limitSpeed(body)
    move(body, bounds)
  }
}

/** Scale for the gentle size pulse at a given time. */
export function pulseScale(body: ChaosBody, timeMs: number): number {
  return 1 + Math.sin(timeMs / CHAOS.PULSE_PERIOD_MS + body.phase) * CHAOS.PULSE_AMOUNT
}
