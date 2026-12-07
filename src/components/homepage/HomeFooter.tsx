import Link from "next/link"
import { Container } from "./Container"
import { Logo } from "./Logo"
import { footerColumns } from "./content"

interface HomeFooterProps {
  signedIn: boolean
}

const LINK_CLASS =
  "rounded-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"

export function HomeFooter({ signedIn }: HomeFooterProps) {
  return (
    <footer className="border-t border-border pt-14 pb-8 text-sm">
      <Container className="grid grid-cols-2 gap-8 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="col-span-full sm:col-span-1">
          <Logo />
          <p className="mt-3.5 max-w-70 text-muted-foreground">
            One fast, searchable, AI-enhanced hub for all your dev knowledge.
          </p>
        </div>
        {footerColumns(signedIn).map((column) => (
          <div key={column.title} className="flex flex-col gap-2.5">
            <h4 className="mb-1 font-semibold">{column.title}</h4>
            {column.links.map((link) =>
              link.href.startsWith("#") ? (
                <a key={link.href} href={link.href} className={LINK_CLASS}>
                  {link.label}
                </a>
              ) : (
                <Link key={link.href} href={link.href} className={LINK_CLASS}>
                  {link.label}
                </Link>
              )
            )}
          </div>
        ))}
      </Container>
      <Container className="mt-12">
        <p className="border-t border-border pt-6 text-[13px] text-muted-foreground">
          &copy; {new Date().getFullYear()} DevStash. All rights reserved.
        </p>
      </Container>
    </footer>
  )
}
