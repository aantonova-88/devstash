# Homepage

## Overview

Turn the static mockup in `prototypes/homepage/` (`index.html`, `styles.css`, `script.js`) into the real marketing homepage at `/`, built with Tailwind and shadcn/ui like the rest of the app. The prototype is the visual reference: same sections, copy, colors, animations and responsive behaviour. The prototype folder stays as is.

## Requirements

### Route

- `src/app/page.tsx` stops redirecting to `/dashboard` and renders the homepage
- `/` stays public (it is not in the protected paths in `auth.config.ts`)
- Export `metadata` with the prototype's `<title>` and description
- Signed-in visitors still see the homepage, but the nav and CTA buttons point to `/dashboard` ("Go to Dashboard") instead of Sign In / Get Started. Read the session once in the page with `auth()` and pass a `signedIn` boolean down

### Sections (in order, matching the prototype)

1. **Nav** — fixed; logo, Features / Pricing anchor links, Sign In + Get Started. Becomes more opaque after 16px of scroll
2. **Hero** — eyebrow, headline with gradient "Developer Knowledge", subtext, Get Started Free + See Features
3. **Chaos → order visual** — "Your knowledge today..." box with 8 floating icons, pulsing arrow (rotates 90° on mobile), "...with DevStash" mini dashboard with type-colored nav dots and top-bordered cards
4. **Features** — 6 cards (Code Snippets, AI Prompts, Instant Search, Commands, Files & Docs, Collections), each with its accent color
5. **AI section** — Pro badge + checklist; `useDebounce.ts` editor mockup with AI tags popping in one by one
6. **Pricing** — Free / Pro cards with "Most Popular" badge and a monthly / yearly switch ($8/month ↔ $72/year, "Billed yearly — $6/month", "Save 25%")
7. **CTA** — "Ready to Organize Your Knowledge?"
8. **Footer** — logo + tagline, link columns, copyright with the current year

### Links

| Element | Target |
|---|---|
| Logo (nav, footer) | `/` |
| Features / Pricing, See Features | `#features` / `#pricing` (smooth scroll, offset for the fixed nav via `scroll-mt-*`) |
| Sign In | `/sign-in` |
| Get Started, Get Started Free, Free plan button | `/register` |
| Go Pro | `/register` (Stripe is not built yet) |
| All of the above when signed in | `/dashboard` |

- Footer: keep only links that resolve (Features, Pricing, Get Started / Sign In). Drop the Resources and Company columns — Docs, Changelog, Support, About, Privacy and Terms have no pages, and no `href="#"` links ship
- Internal links use `next/link`; anchor links can be plain `<a>`

## Technical

### Server vs client components

Everything is a server component unless it needs the browser. Client components (`"use client"`) only for:

- `HomeNav` — scroll listener for the opacity change
- `ChaosIcons` — the `requestAnimationFrame` animation (drift, wall bounce, ±18° rotation, scale pulse, pointer repel within 110px, pairwise separation, paused off-screen via `IntersectionObserver`). Port the logic from `script.js`; clean up the frame loop, observer and listeners on unmount
- `PricingToggle` — billing switch state; owns only the Pro card's price/period/note, the rest of the pricing section stays server-rendered
- `Reveal` — small wrapper that fades children in when scrolled into view (one shared `IntersectionObserver` or one per instance, unobserve after reveal)
- `AiTags` — staggered tag pop-in when the editor scrolls into view (may reuse `Reveal` with a per-child delay instead of its own component)

Server components: `HomePage` sections (`Hero`, `Features`, `AiSection`, `Pricing`, `Cta`, `HomeFooter`), the mini dashboard and the editor mockup.

### Files

- `src/components/homepage/` — one file per section plus the client components above
- `src/components/homepage/content.ts` — the section data: feature cards, AI checklist, plan features, prices, footer links, chaos icon list. Sections map over this instead of repeating markup
- Reuse the existing logo markup if the sidebar's "ds" mark can be extracted into a shared `Logo` component; otherwise create `Logo` and use it in both nav and footer

### Styling

- Tailwind utilities + shadcn `Button` (`buttonVariants` for links, as `SignInForm` does) and `Switch` for the billing toggle. No new CSS file, no inline styles beyond a CSS variable for per-card accent color (as `ItemCard` does with `borderLeftColor`)
- Colors are the seeded item type colors (snippet `#3b82f6`, prompt `#8b5cf6`, command `#f97316`, note `#fde047`, file `#6b7280`, image `#ec4899`, link `#10b981`) and the app's theme tokens — same choice as the mockup
- Feature icons from `lucide-react` (`Code`, `Sparkles`, `Search`, `Terminal`, `File`, `FolderOpen`); the 8 chaos icons keep the prototype's simple line SVGs (no brand logos)
- Keyframes (arrow pulse, tag pop) go in `src/app/globals.css` as `--animate-*` in `@theme` with matching `@keyframes`; no `tailwind.config.*`
- Respect `prefers-reduced-motion`: `motion-reduce:` variants for CSS animations, and `ChaosIcons` / `Reveal` skip animating when the media query matches
- Content must be readable without JS: reveal targets are visible in the server HTML and only hidden once the client component has mounted

### Responsive

- Hero visual: three columns on desktop, stacked on mobile with the arrow pointing down
- Feature grid: 3 → 2 → 1 columns; pricing and AI section: 2 → 1
- Nav links hide below `sm`; no horizontal overflow at 375px

### Clean code

- No duplicated markup: cards, checklist items, footer columns and plan cards render from `content.ts`
- Keep components small; no prop drilling beyond `signedIn`
- No unused CSS classes or leftover prototype IDs

## Testing

- No unit tests expected — this is UI only (components and pages are outside the Vitest scope). If any pure helper ends up in `src/lib` (e.g. the chaos physics step), test it there
- Verify in the browser at 1440px and 375px, signed out and signed in: every link goes to the right place, anchor links land below the fixed nav, icons animate and flee the pointer, the toggle switches both ways, sections reveal on scroll, reduced motion stops the animations, no console errors
- Run `npm run test`, `npm run lint`, `npm run build`

## Docs

- `context/project-overview.md` routing table: `/` → marketing homepage (was "Redirect to /dashboard")
