"use client"

import Link from "next/link"
import { useSyncExternalStore } from "react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Container } from "./Container"
import { Logo } from "./Logo"
import { SECTION_LINKS } from "./content"

const SCROLL_THRESHOLD = 16

function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true })
  return () => window.removeEventListener("scroll", onChange)
}

const isScrolled = () => window.scrollY > SCROLL_THRESHOLD

export function HomeNav() {
  const scrolled = useSyncExternalStore(subscribe, isScrolled, () => false)

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 h-16 border-b backdrop-blur-md transition-colors duration-300",
        scrolled ? "border-border bg-background/90" : "border-transparent bg-background/35"
      )}
    >
      <Container className="flex h-full items-center gap-8">
        <Logo />
        <nav aria-label="Main" className="hidden gap-6 text-sm text-muted-foreground sm:flex">
          {SECTION_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex gap-2">
          <Link
            href="/sign-in"
            className={buttonVariants({
              variant: "ghost",
              size: "lg",
              className: "hidden text-muted-foreground sm:inline-flex",
            })}
          >
            Sign In
          </Link>
          <Link href="/register" className={buttonVariants({ size: "lg" })}>
            Get Started
          </Link>
        </div>
      </Container>
    </header>
  )
}
