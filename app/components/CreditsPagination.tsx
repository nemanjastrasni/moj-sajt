import Link from "next/link"
import { creditsPagePath } from "@/lib/seo/credits"
export default function CreditsPagination({ base, page, pages }: { base: string; page: number; pages: number }) {
  if (pages < 2) return null
  return <nav aria-label="Stranice izvora / Source pages" className="my-6 flex flex-wrap gap-4">
    {Array.from({ length: pages }, (_, index) => index + 1).map(number =>
      <Link key={number} prefetch={false} href={creditsPagePath(base, number)} aria-current={number === page ? "page" : undefined} className="underline underline-offset-2">{number}</Link>)}
  </nav>
}
