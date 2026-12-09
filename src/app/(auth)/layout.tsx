import { HomeNav } from "@/components/homepage/HomeNav"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HomeNav />
      <main className="flex min-h-screen items-center justify-center bg-background px-4 pt-24 pb-8">
        {children}
      </main>
    </>
  )
}
